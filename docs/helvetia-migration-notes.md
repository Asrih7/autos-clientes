# Helvetia Design System migration notes

The Baloise → Helvetia DS migration (`@helvetia-design/*` 0.2.0, Angular 22) is finished and merged. This file keeps only what is still relevant.

## Open items

- **Sass mixins:** `@helvetia-design/styles/scss/mixins` cannot be compiled (it forwards `@helvetia-design/tokens/dist/sass/base.tokens.scss`, which the tokens package does not export). Report it to the Helvetia DS team. Workaround: `@media screen and (max-width: 768px)` (the Helvetia tablet breakpoint is 769px) in `apps/mnv-autos-clientes-ng/src/styles.scss`, `libs/ui/.../grid-tarjetas` and `step-p18-coberturas-opcionales`. Replace with the mixin once fixed.
- **Visual check:** the Baloise `structure`/`core` stylesheets are gone. Verify base typography, form defaults and spacing in both wizard flows (`MATRICULA` and `MANUAL`) with `npm start`.
- **`datos-persona`:**
  - `sexo` radio group uses `interface="tile"` (block cards, border + tint when selected) instead of Baloise buttons.
  - `paisTelefono` lost its search filter (`ds-select` has no `filter`; `searchable` is the closest option). `noDataLabel` remains as a `TODO(ds-migrate)` comment at `datos-persona.component.html:201`.
  - `required="true"` now reaches the native controls, so native validation applies.
  - `focusFirstInvalidField` may not focus `ds-select` (its `getInputElement()` can be `undefined`).
- **Toasts:** headings come from `notifications.heading.{success,info,warning,error}` and are translated when the toast is created, so they do not update if the language changes while it is open.

## Decisions to keep in mind

- **`--bal-*` → `--ds-alias-*` tokens** (visually approximate): space `normal/large/xx-large` → `space-gap-base/lg/2xl`; border width `normal/small` → `border-width-base/hairline`; color `primary/white/warning` → `surface-primary/white/warning`; radius `rounded/large` → `radius-rounded/lg`; transition → `0.3s ease`; focus shadow → two rings from `--ds-alias-interaction-focus-*`; text size/line height `large` → `text-size-lg` / `1.5`.
- **Responsive sizing classes** (`mobile:w-full`, `tablet:w-4`, …) are provided by `apps/mnv-autos-clientes-ng/src/styles/_responsive-utils.scss` with the same values and breakpoints (mobile < 769px, tablet >= 769px, desktop >= 1024px).
- **Event typing:** handlers use `Ds*CustomEvent` from `@helvetia-design/core` and read `event.detail`; a cleared field yields `null` (Baloise gave `undefined`), mapped with `?? ''`.
- **Known test debt (predates the migration):** `core` has 1 failing spec and `features` 20 of 24 spec files fail on missing providers.
