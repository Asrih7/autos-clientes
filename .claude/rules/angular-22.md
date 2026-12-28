---
paths:
  - 'apps/**/*.ts'
  - 'libs/**/*.ts'
---

# Angular 22 (zoneless, signals)

The app is zoneless (`provideZonelessChangeDetection`), so anything that changes state must notify Angular through signals.

## Components and DI

- Standalone only. No `@NgModule`. List dependencies in `imports: [...]`; import `Ds*` classes individually (`import { DsButton } from '@helvetia-design/angular'`).
- Use `input()`, `input.required()`, `output()` and `model()`. No `@Input()`, `@Output()`, `@HostBinding` or `@HostListener` (use the `host: {}` metadata).
- Inject with `inject()` as a field initializer. Constructors are only for `effect()` or setup that needs them, and take no parameters.
- Do not add `ChangeDetectionStrategy.OnPush`: the app is zoneless, so it is not needed. Change detection is driven by signals and template events.
- Use `protected` for members only the template reads and `readonly` for injected services and signals.
- Selectors: `lib-*` in libs, `app-*` in the app. Class, file and member names follow the existing Spanish domain naming (`step-p9-anos-carnet`, `elementoClick`, `idSeleccionado`).

## State and reactivity

- Prefer `signal()`, `computed()`, `effect()` and `linkedSignal()` for component and UI state. `Subject`/`BehaviorSubject` are fine when a stream is the better fit (event buses, debouncing, token-refresh queues, multicasting); choose the simpler of the two. Never depend on Zone.js (`NgZone.onStable`, `setTimeout` to trigger a refresh).
- Bridge RxJS at the edges only (`toSignal`, `toObservable`, `takeUntilDestroyed`). HTTP calls stay in `data` services; components read results into signals.
- Prefer `computed()` over `effect()` that writes to another signal.

## Templates

- Control flow: `@if`, `@for (x of xs; track x.id)`, `@switch`, `@defer`. Never `*ngIf`, `*ngFor`, `*ngSwitch` or `ngClass`/`ngStyle` (use `[class.x]` and `[style.x]`).
- `@for` always has a stable `track` (an id, never `$index` for data that can reorder).
- Template-driven event handlers are `protected` methods named `onXxx`; keep logic out of templates.

## Store invariants (`libs/data/src/lib/store/+state`)

- Never write to the `CorePersistenceStore` signal directly. Mutate only through `coreStore.updateGlobalSlice(...)` with a pure reducer from `store/+state/reducers/`.
- Slice stores (`VehiculoStore`, `HistorialRiesgoStore`, `RolesStore`, `ContratacionStore`) expose `computed` views only.
- When adding a field to `contratacion`, decide whether it affects the price. If it does not, exclude it in `entradaTarificable()`, otherwise changing it clears the selected price and sets `metadata.requiereRecotizacion`.
- New wizard steps also touch `WizardStep`, routes, `InsuranceFlowService`, `InsuranceNavigationService`, the shell lists and the i18n files (see CLAUDE.md).

## Tests

- Vitest + AnalogJS. Each lib's `src/test-setup.ts` calls `setupTestBed()` (zoneless by default), so do not add zone.js or `provideZonelessChangeDetection()` per spec. Await `fixture.whenStable()` instead of relying on `fixture.detectChanges()` loops. Provide the real dependencies (Transloco, router, Ds services) or stub them in the spec.
