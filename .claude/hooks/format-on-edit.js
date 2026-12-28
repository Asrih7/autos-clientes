#!/usr/bin/env node
// PostToolUse(Edit|Write): run prettier on the modified file. Never blocks.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

let payload = {};
try {
	payload = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
} catch {
	process.exit(0);
}
const file = payload.tool_input?.file_path;
if (!file || !fs.existsSync(file)) process.exit(0);
if (!/\.(ts|tsx|js|mjs|cjs|mts|json|html|css|scss|md|ya?ml)$/i.test(file)) process.exit(0);
if (file.split(path.sep).join('/').includes('/node_modules/')) process.exit(0);

const r = spawnSync('npx', ['--no-install', 'prettier', '--write', '--ignore-unknown', file], {
	cwd: payload.cwd || process.cwd(),
	encoding: 'utf8',
	shell: true,
});
if (r.status !== 0) process.stderr.write(`prettier failed for ${file}:\n${r.stderr}\n`);
process.exit(0);
