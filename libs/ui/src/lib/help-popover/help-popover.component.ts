import { Component, input } from '@angular/core';
import { DsButton, DsPopup } from '@helvetia-design/angular';
import { TranslocoDirective } from '@jsverse/transloco';

let siguienteIdPopup = 0;

@Component({
	selector: 'lib-help-popover',
	imports: [DsButton, DsPopup, TranslocoDirective],
	templateUrl: './help-popover.component.html'
})
export class HelpPopoverComponent {
	/** Cada instancia necesita su propio id: ds-popup abre todos los popups cuyo id coincide con el data-popup pulsado. */
	protected readonly popupId = `help-popover-${++siguienteIdPopup}`;
	readonly text = input.required<string>();
}
