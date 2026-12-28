#!/usr/bin/env node
// PreToolUse(Bash) gate: runs only for `git commit`. Exit 2 blocks the commit and feeds stderr back to Claude.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const fail = (msg) => {
	process.stderr.write(`${msg}\n`);
	process.exit(2);
};

let payload = {};
try {
	payload = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
} catch {
	process.exit(0);
}

const command = payload.tool_input?.command ?? '';
const cwd = payload.cwd || process.cwd();
// Matches `git commit`, also with global options (git -C dir commit).
if (!/\bgit\b(\s+(-[cC]\s+\S+|--\S+|-\S+))*\s+commit\b/.test(command)) process.exit(0);

// 1. Block --no-verify (and its short form -n, including combined short flags like -an).
const tail = command.slice(command.search(/\bcommit\b/));
if (/(^|\s)--no-verify\b/.test(tail) || /(^|\s)-[a-zA-Z]*n[a-zA-Z]*(\s|$)/.test(tail.replace(/(['"]).*?\1/gs, ''))) {
	fail('BLOCKED: `--no-verify` / `-n` is not allowed. Husky/commitlint hooks must run. Remove the flag and fix any failures instead.');
}

// Extract commit message(s): heredoc, -m "..." / -m '...' / --message=..., or -F file.
function extractMessage(cmd) {
	const heredoc = cmd.match(/<<-?\s*['"]?(\w+)['"]?\r?\n([\s\S]*?)\r?\n\s*\1\b/);
	if (heredoc) return heredoc[2];
	const parts = [];
	const re = /(?:-m|--message)(?:\s+|=)(?:"((?:[^"\\]|\\.)*)"|'([^']*)'|(\S+))/g;
	let m;
	while ((m = re.exec(cmd))) parts.push(m[1] ?? m[2] ?? m[3]);
	if (parts.length) return parts.map((p) => p.replace(/\\"/g, '"')).join('\n\n');
	const f = cmd.match(/(?:-F|--file)(?:\s+|=)(\S+)/);
	if (f && f[1] !== '-') {
		try {
			return fs.readFileSync(path.resolve(cwd, f[1].replace(/^['"]|['"]$/g, '')), 'utf8');
		} catch {
			return null;
		}
	}
	return null;
}

// Nx/Vitest break when NX_WORKSPACE_ROOT_PATH has a lowercase drive letter, so normalise it.
const env = { ...process.env, NX_DAEMON: 'false' };
try {
	env.NX_WORKSPACE_ROOT_PATH = fs.realpathSync.native(cwd);
} catch {
	delete env.NX_WORKSPACE_ROOT_PATH;
}

function run(label, cmd, args, input) {
	const r = spawnSync(cmd, args, { cwd, env, input, encoding: 'utf8', shell: true, maxBuffer: 64 * 1024 * 1024 });
	if (r.status !== 0) {
		fail(`COMMIT BLOCKED: ${label} failed (exit ${r.status}).\n\n--- stdout ---\n${r.stdout}\n--- stderr ---\n${r.stderr}`);
	}
}

// 2. commitlint
const message = extractMessage(command);
if (message === null) {
	process.stderr.write('Note: no commit message found in command (amend/editor?); commitlint skipped here, Husky will still check it.\n');
} else {
	run('commitlint', 'npx', ['--no-install', 'commitlint'], message);
}

// 3. lint + unit tests
run('npm run lint', 'npm', ['run', 'lint']);
run('npx nx run-many -t test', 'npx', ['nx', 'run-many', '-t', 'test']);
process.exit(0);
