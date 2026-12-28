---
name: helvetia-ds
description: Reference for the Helvetia Design System (@helvetia-design/angular 0.2.0) used in this repo. Consult it whenever creating or modifying UI (templates, SCSS, forms, dialogs, toasts) to pick the right Ds* component, inputs, events and --ds-* tokens.
---

# Helvetia Design System (0.2.0)

Use this before writing any UI. Prefer an existing `ds-*` component over custom markup. Authoritative sources if something here is not enough:

- Component API: `node_modules/@helvetia-design/core/docs/components.json` (props, events, slots per tag) and `html.html-data.json`.
- Angular wrappers and services: `node_modules/@helvetia-design/angular/dist/types/helvetia-design-angular.d.ts`.
- Tokens: `node_modules/@helvetia-design/tokens/dist/css/base.tokens.css`. Utilities: `node_modules/@helvetia-design/styles/dist/css/utilities.css`.
- Storybook: https://helvetia-design.vercel.app

## Usage in this repo

- Standalone wrappers: `import { DsButton, DsInput } from '@helvetia-design/angular'` and add to the component's `imports`. Types: `Ds*CustomEvent` from `@helvetia-design/core`.
- Global setup is done: `provideDesignSystem({ defaults: { brand: 'helvetia', region: 'ES', language: 'es' } })` in `app.config.ts`; tokens and utilities are loaded in `apps/mnv-autos-clientes-ng/src/styles.scss`.
- Events are camelCase `ds*` and the payload is `event.detail`: `(dsChange)`, `(dsInput)`, `(dsBlur)`, `(dsFocus)`, `(dsClick)`. A cleared field gives `null`.
- Form controls work with `formControl`/`formControlName` (via `DsValueAccessor`) or `[value]` + `(dsChange)`. There is no `ds-field` wrapper: put `label`, `required`, `description`, `invalid`, `invalidText` on the control itself.
- Enum-like props (`color`, `size`, `space`) take the string values listed below. Invalid values silently do nothing.

## Components (selector: key props; events)

**Actions**

- `ds-button`: `color` (primary default, `danger|ghost|brand-green|brand-purple|brand-red|brand-yellow`), `size` (`sm|lg`), `icon`, `iconRight`, `loading`, `disabled`, `wide`, `flat`, `inverted`, `square`, `href`/`target`, `elementType` (`button|submit|reset`), `a11yLabel`; `dsClick`, `dsNavigate`. `ds-button-group` groups buttons. `ds-close` is the close icon button.
- `ds-tooltip`, `ds-popup`, `ds-drawer`, `ds-sheet`: overlays and popovers.

**Form controls** (common props: `label`, `description`, `required`, `disabled`, `readonly`, `invalid`, `invalidText`, `name`, `value`, `autoInvalidOff`)

- `ds-input`: `inputmode`, `mask`, `pattern`, `min/max`, `minLength/maxLength`, `placeholder`, `debounce`, `loading`, `autocomplete`; `dsInput`, `dsChange`, `dsBlur`, `dsFocus`, `dsKeyPress`. Has `getInputElement()`.
- `ds-textarea`, `ds-number-input`, `ds-slider`, `ds-counter`, `ds-phone-input` (`country`, `initialCountry`, `countries`; `dsCountryChange`), `ds-datepicker` (`min`, `max`, `defaultDate`, `allowedDates`, `inline`, `freeSolo`; `dsChange`), `ds-toggle`, `ds-file-upload`.
- `ds-select` + `ds-select-option` (`[value]`) / `ds-select-optgroup`: `placeholder`, `searchable`, `clearable`, `multiple`, `options`/`optionGroups` (data-driven alternative); `dsChange`.
- `ds-radio-group` + `ds-radio`: `tile`, `tileColor`, `cols`/`colsTablet`/`colsMobile` (1-4), `vertical`, `labelPosition`, `hideTrigger`, `allowEmptySelection`; `dsChange`.
- `ds-checkbox` (`checked`, `tile`, `label`; `dsChange`) and `ds-checkbox-group` (carries `name`, `invalid`, `invalidText` for one or more checkboxes).
- `ds-segment` + `ds-segment-item`: segmented choice.

**Layout and content**

- `ds-stack`: flex layout. `direction`, `align`, `space`/`spaceRow`/`spaceColumn`, `p`/`px`/`py` with `2xs|xs|sm|base|md|lg|xl|2xl|none`, `useWrap`, `fitContent`.
- `ds-card` (+ `ds-card-header|title|subtitle|content|actions`): `color`, `space` (`sm|lg`), `clickable`, `selected`, `tile`, `flat`, `fullheight`, `dense`.
- `ds-heading`: `level` (`h1..h5|display|display-2|p|span`), `visualLevel`, `space` (`none|top|bottom|all`), `subtitle`. `ds-text`: `size` (`xs..5xl|lead|small`), `color`, `bold`, `align`, `space`, `inline`. `ds-label`, `ds-divider`, `ds-content`, `ds-list` + `ds-item`, `ds-data` (+ `-item|-label|-value`), `ds-hint` (+ `-title|-text`), `ds-shape`.
- `ds-icon`: `name`, `size` (`sm|md|lg|xl`), `color`; `ds-brand-icon`, `ds-logo`.
- `ds-accordion`, `ds-tabs` (+ `ds-tab`, `ds-tab-panel`), `ds-steps` (+ `ds-step`, `ds-step-panel`), `ds-pagination`, `ds-carousel` (+ `ds-carousel-item`), `ds-progress-bar` (`value`, `color`, `background`), `ds-spinner`.
- `ds-tag` (`color`, `size`, `closable`; `dsCloseClick`) and `ds-tag-group`, `ds-badge`.
- `ds-app-navbar`, `ds-app-footer`, `ds-root` (app shell pieces).

**Feedback**

- `ds-notification` (inline banner): `color` (`default|info|danger|outline-*`), `heading`, `closable`, `size`, `noIcon`; `dsCloseClick`.
- Programmatic (inject): `DsToastService.create({ heading, message, color, ... })` returns the id, `dismiss(id)`, `dismissAll()`; `DsSnackbarService`; `DsModalService.create(Component, props, { closable, modalWidth, fullscreen, label })`. `ds-toast`, `ds-snackbar` and `ds-alert-container` render them. This repo's toasts go through `notification-listener.service.ts` with `notifications.heading.*` i18n keys.
- `ds-modal`: `open`, `closable`, `fullscreen`, `modalWidth`, `label`; `dsDidPresent`, `dsDidDismiss`.

Other injectables: `DsBreakpointsService`, `DsConfigService`, `DsOrientationService`.

## Tokens (CSS custom properties, `--ds-*`)

Use in SCSS with `var(--ds-...)`. Prefer these two families:

- `--ds-alias-*`: semantic tokens. Categories: `action-{primary|secondary|tertiary|ghost|danger|success|warning|info|disabled|brand|inverted}-*`, `surface-{primary|white|grey|highlight|selected|hover|disabled|danger|success|warning|info|green|purple|red|sky|yellow|inverted|transparent|backdrop}`, `text-*`, `border-{color|width|style|composite}-*`, `radius-{xs|base|md|lg|rounded|none}`, `space-{gap|margin|padding}-*` (sizes `2xs..2xl`), `size-{control|icon|...}`, `shadow-box`, `opacity-*`, `interaction-focus-*`, `breakpoint-{tablet|desktop}`, `container-width`.
- `--ds-device-*`: responsive space/text/container values (`--ds-device-space-md`, `--ds-device-text-*`, `--ds-device-container-space`) that already switch per mobile/tablet/desktop.
- Avoid `--ds-global-*` (raw palette, elevation, fonts) and component tokens (`--ds-button-*`, `--ds-card-*`, ...) in app code. Component tokens are only for deliberate, documented overrides.

## Utilities and breakpoints

- Classes from `@helvetia-design/styles` utilities: spacing `m|p` + `t|r|b|l|x|y` (`mt-*`, `px-*`), `gap-*`, `row-gap-*`, `column-gap-*`, sizing `w-*`/`h-*`, text `text-*`, colors `bg-*` and `text-on-*`, borders `border-*`.
- Breakpoints: mobile < 769px, tablet >= 769px, desktop >= 1024px. `@helvetia-design/styles/scss/mixins` does not compile here, so write plain `@media`. Responsive width helpers (`mobile:w-full`, `tablet:w-4`, ...) come from `apps/mnv-autos-clientes-ng/src/styles/_responsive-utils.scss`.

## Checklist for a new or changed UI

1. Is there a `ds-*` component for it? Use it before custom markup.
2. Imports: only the `Ds*` classes the template uses.
3. Colors, spacing, radius and type from `--ds-alias-*` / `--ds-device-*` or utilities. No raw values.
4. All text through Transloco, keys in both `es.json` and `en.json`.
5. Verify the prop values in `components.json` if unsure; run the app (`npm start`) for visual checks.
