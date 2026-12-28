# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Customer-facing car-insurance quoting/contracting wizard ("tarificación" → "contratación") for Caser/Helvetia. Nx 24 monorepo, Angular 22 (standalone components, **zoneless** change detection, signals), Helvetia Design System (`@helvetia-design/angular`, `Ds*` components, `ds-*` tags), Transloco for i18n. Node 24.13.1 is required. Code, comments and domain names are in Spanish.

## Commands

Always run tasks through Nx.

```bash
npm start                                   # nx serve mnv-autos-clientes-ng (dev, uses proxy.config.json)
npm run build:docker                        # production build with environment.docker.ts → dist/repository
npm test                                    # unit tests of the app only
npx nx test <project>                       # project = mnv-autos-clientes-ng | core | data | features | shared | ui
npx nx run-many -t test                     # all unit tests
npx nx test data -- src/lib/services/p2-marcas.service.spec.ts   # single spec file (path relative to the project root; vitest runs with cwd = libs/<project>)
npx nx test data -- -t "test name"          # filter by test name
npx nx test <project> -- --coverage
npm run lint                                # nx run-many -t lint
npm run format / npm run format:check       # Prettier (tabs, single quotes, printWidth 120, no trailing commas)
npx nx e2e mnv-autos-clientes-ng-e2e        # Cypress
```

- Unit tests use Vitest + AnalogJS (`vite.config.mts` per lib, `vitest.config.ts` in the app; jsdom, globals). The `test` target is inferred by the `@nx/vitest` plugin. Libs have no `build` target; they are consumed from source through `tsconfig.base.json` path aliases (`@mnv-autos-clientes/{core,data,features,shared,ui}`).
- `tools/generate-app-info.js` runs before `start`/`build:docker`/`install` and regenerates `src/assets/config/app-info.json`.
- Commits must follow Conventional Commits (commitlint `commit-msg` hook), e.g. `feat: ...`. The `pre-push` hook runs `nx run-many -t test/build --projects=tag:lib`, but no project has the `lib` tag (tags are `scope:*`).
- Branch from and open MRs against `environment/integration`. `master` only holds the initial skeleton commit, even though git reports it as the default branch.
- `.npmrc` points to the internal Caser Artifactory registry and sets `legacy-peer-deps=true`, so peer dependencies are neither installed nor checked. Declare runtime peers explicitly in `package.json` and verify them with `npm ls --all --legacy-peer-deps=false`.
- In dev, `/mnv-bff-autos-clientes-sb` (BFF) and `/mnv-seguridad-sb` (auth) are proxied to the `rosa-test-back` environment.

## Architecture

The rule from the README: `apps/` only orchestrates (bootstrap, root routing, global providers in `app.config.ts`); all real logic lives in `libs/`. Lib dependencies are enforced by `@nx/enforce-module-boundaries` in [eslint.config.mjs](eslint.config.mjs):

| Tag              | May depend on              |
| ---------------- | -------------------------- |
| `scope:app`      | features, core, shared, ui |
| `scope:features` | data, ui, shared, core     |
| `scope:core`     | data, shared               |
| `scope:data`     | shared                     |
| `scope:ui`       | shared                     |
| `scope:shared`   | shared                     |

Import other libs only through their public `src/index.ts` barrel. Anything new that another lib needs must be exported there.

### libs

- **shared**: framework-agnostic contracts. Includes `WizardStep` (the union of all step route paths), `API_CONFIG_TOKEN` (the app provides `environment` through it), constants, and date and person validation utils.
- **data**: everything about the BFF and wizard state.
  - `services/`: one service per wizard step or backend operation (`pN-*.service.ts`, `cotizacion`, `contratar`, `generar-proyecto`, `recuperar-proyecto`, …). They extend `BaseApiService` and call `invocarAutos()`, which prefixes `environment.apiPaths.autos`.
  - `dtos/` hold backend shapes, `models/` hold UI shapes, and `mappers/` convert between them.
  - `mappers/gestion-proyecto-engine/` builds the large "gestión de proyecto" request from per-block mappers (tomador, riesgos-autos, garantías, …).
  - `store/+state/`: signal-based stores (see below).
- **core**: app-wide behaviour. Includes auth (`AuthSessionService`, `initializeAuthentication` app initializer that logs in with technical credentials, and `authInterceptor`, which adds both `Authorization: Bearer` and `x-token` and queues requests during re-auth), `loadingInterceptor`/`LoadingService`, and the wizard flow engine (`InsuranceFlowService`, `InsuranceNavigationService`, `insuranceFlowGuard`).
- **features**: `auto-insurance/`. `AutoTarificacionComponent` is the shell (progress bar, header, next/back buttons, `<router-outlet>`). `steps/step-pN-*` hold one lazy-loaded component per step, and `recuperar-proyecto` resumes a saved budget.
- **ui**: reusable presentational components (price summary, card grid, person-data form, Google Places autocomplete, …).

### State

- `CorePersistenceStore` holds one `signal<AutoInsuranceState>` (slices: `metadata`, `configuracion`, `vehiculo`, `historialRiesgo`, `datosFormularioActivo`, `roles`, `contratacion`; see `models/insurance-state.model.ts`). An `effect` persists it to `sessionStorage` (`auto_insurance_wizard_draft`) and it rehydrates on load.
- Slice stores (`VehiculoStore`, `HistorialRiesgoStore`, `RolesStore`, `ContratacionStore`) expose `computed` views and mutate only via `coreStore.updateGlobalSlice(...)`, using pure functions in `store/+state/reducers/`. Don't write to the global signal any other way.
- `updateGlobalSlice` detects changes to the "rateable input" (everything except payment, selected modality and coverages, etc.). On such a change it clears the selected price and sets `metadata.requiereRecotizacion = true`, which forces a new quote when the user returns to the price grid (`precios`). New `contratacion` fields that shouldn't invalidate the quote must be excluded in `entradaTarificable()`.

### Wizard flow

The step order is dynamic and computed in `InsuranceFlowService.activeStepsMap`. It depends on `metadata.tipoFlujo` (`MATRICULA` = lookup by license plate vs `MANUAL` = brand/model/characteristics), whether the user has a previous insurer, and role answers (owner/driver/second driver).

- Navigation forward goes through the pseudo-route `/autos/next`. `insuranceFlowGuard` checks `flowService.canContinue(currentStep)` and redirects to `getNextStep()`.
- Every step route is guarded. `getAccessRedirect()` sends the user back to the first incomplete prerequisite, and steps not in the active map are rejected.
- `InsuranceNavigationService` tracks the current step and back-history (also persisted in sessionStorage) and `canGoForward` (enables the shell's next button). Per-step validation helpers live in `data/store/insurance-state.utils.ts` (`canContinueFromWizardStep`).
- Recovered projects (`metadata.proyectoRecuperado`) skip historical re-validation when navigating back.

**Adding or changing a step usually touches all of these:**

1. `WizardStep` in shared
2. The route in `features/.../auto-insurance.routes.ts` (with `canActivate: [insuranceFlowGuard]`)
3. `activeStepsMap`, `getAccessRedirect` and `canContinue` in `InsuranceFlowService`
4. `canGoForward` in `InsuranceNavigationService`
5. The shell's `mostrarCabeceraPaso`/`tooltipText` lists in `AutoTarificacionComponent`
6. i18n keys in `apps/mnv-autos-clientes-ng/src/assets/i18n/{es,en}.json`

### i18n

Transloco with `es` (default) and `en`, loaded over HTTP from `assets/i18n/*.json`. To add a language, create `assets/i18n/<lang>.json` and add it to `availableLangs` in `app.config.ts`. Nothing else is needed; the footer picks it up automatically.

### Environment / config

- `environment.ts` (dev) is replaced by `environment.docker.ts` in the `docker` build configuration.
- SSO/OCP runtime config comes from `assets/config/config.json` via `@archit-lib-helvetiang/core` (`provideStoreConfigOnEnvironment`, `HeOCPSSOProvider`, `HeOCPSSOAuthGuardService` on the `/autos` route).
- Brand and insurer logos come from `libs/shared/src/lib/assets/images/{marcas,aseguradoras}` and are copied into `assets/images/` by the app build config.

<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

## General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax

<!-- nx configuration end-->

## Pre-Commit & Hook Failure Policy

- Never pass `--no-verify` (or `-n`) to `git commit`. A PreToolUse hook (`.claude/hooks/pre-commit-gate.js`) blocks it and runs commitlint, `npm run lint` and `npx nx run-many -t test` before every commit.
- If the pre-commit hook fails on lint, test, or commitlint, do not automatically edit files or retry the commit. Instead, show a clear summary of the failure, explain the root cause, and propose the recommended fix, then wait for the user's confirmation before modifying code.
