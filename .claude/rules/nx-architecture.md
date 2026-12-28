---
paths:
  - 'libs/**/*'
  - 'apps/**/*'
---

# Nx 24 architecture

## Layer boundaries (enforced by `@nx/enforce-module-boundaries` in `eslint.config.mjs`)

| Tag              | May depend on              |
| ---------------- | -------------------------- |
| `scope:app`      | features, core, shared, ui |
| `scope:features` | data, ui, shared, core     |
| `scope:core`     | data, shared               |
| `scope:data`     | shared                     |
| `scope:ui`       | shared                     |
| `scope:shared`   | shared                     |

- `apps/` only orchestrates (bootstrap, root routing, global providers). Put logic in `libs/`.
- `ui` is presentational: no stores, no HTTP, no router. Inputs and outputs only.
- A lower layer must never import a higher one (for example `data` must not import `core` or `ui`).

## Imports

- Cross-library imports use only `@mnv-autos-clientes/{core,data,features,shared,ui}` (the `src/index.ts` barrel). No deep imports into another lib and no relative paths (`../../`) that leave a lib.
- Anything another lib needs must be exported from that lib's `src/index.ts`. Do not export internals "just in case".
- Inside a lib, use relative imports. Do not import a lib through its own alias.

## Tooling

- Always run tasks through Nx: `npx nx test <project>`, `npx nx lint <project>`, `npx nx affected -t lint test`, `npx nx run-many -t test`. Projects: `mnv-autos-clientes-ng`, `core`, `data`, `features`, `shared`, `ui`.
- Prefer the Nx MCP tools for workspace questions (projects, targets, graph). If the MCP server is down, use `npx nx show project <name>` or `npx nx graph`.
- Scaffold with Nx generators (`nx g`), not by hand-copying folders; libs have no `build` target.
- Never run raw `vitest`, `eslint` or `ng` directly. On Windows set `NX_WORKSPACE_ROOT_PATH` with the proper drive-letter case (`C:\...`) and `NX_DAEMON=false` if Vitest under Nx misbehaves.
- Commits follow Conventional Commits and are gated by `.claude/hooks/pre-commit-gate.js` (see CLAUDE.md).
