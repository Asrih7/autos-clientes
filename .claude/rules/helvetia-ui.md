---
paths:
  - 'libs/ui/**/*'
  - 'libs/features/**/*'
  - 'apps/**/*.html'
  - 'apps/**/*.scss'
---

# Helvetia Design System UI

Read the `helvetia-ds` skill (`.claude/skills/helvetia-ds/SKILL.md`) before creating or changing any UI.

## Helvetia first

- Before writing custom markup for a button, input, select, radio, checkbox, card, modal, alert, tag, tabs, steps, spinner or layout stack, check whether a `Ds*` component exists (`ds-*` tag). Use it.
- Import the standalone class from `@helvetia-design/angular` (`DsButton`, `DsInput`, ...). Do not use Baloise (`bal-*`, `@baloise/*`); it has been removed.
- Forms: bind `ds-*` form controls with `[formControl]`/`formControlName` (the library supplies `DsValueAccessor`) or with `[value]` plus `(dsChange)`, reading `event.detail`. Show errors with `invalid` + `invalidText`, and `label`/`required` on the control (there is no wrapper field).
- Notifications use `DsToastService` / `DsSnackbarService`; dialogs use `DsModalService` or `ds-modal`. Do not build custom overlays.
- Layout: `ds-stack` and the utility classes before bespoke flex/grid CSS.

## No hard-coded styles

- No raw hex/rgb colors, no ad-hoc `px`/`rem` for spacing, radius, font size or breakpoints when a token or utility exists.
- Use tokens: `var(--ds-alias-*)` (surface, action, border, text, size, space) and `var(--ds-device-*)` (responsive space/text) in SCSS. Do not use `--ds-global-*` or component tokens (`--ds-button-*`) directly in app styles.
- Use utility classes (`@helvetia-design/styles` utilities: `m*/p*/gap`, `w-*`, `text-*`, `bg-*`) in templates. App-specific responsive sizing lives in `apps/mnv-autos-clientes-ng/src/styles/_responsive-utils.scss`.
- Breakpoints: mobile < 769px, tablet >= 769px, desktop >= 1024px. The Helvetia Sass mixins do not compile (see `docs/helvetia-migration-notes.md`), so use `@media` with these values.
- Do not restyle `ds-*` internals with `::ng-deep`. Use component props, tokens or `::part()`.

## i18n

- Every user-facing string (text, `label`, `placeholder`, `invalidText`, `heading`, tooltips, `aria-label`, toasts) goes through Transloco: `{{ 'clave' | transloco }}` or the `*transloco` directive. Never literal Spanish or English in templates or `.ts`.
- Add each new key to both `apps/mnv-autos-clientes-ng/src/assets/i18n/es.json` and `en.json` in the same change, under the existing nesting (`tarificacion.stepN.*`).
- Pass dynamic values with Transloco params, not string concatenation.
