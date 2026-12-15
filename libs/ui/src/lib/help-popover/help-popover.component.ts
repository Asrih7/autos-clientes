import { Component, input } from '@angular/core';
import { BalButton, BalPopover, BalPopoverContent } from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';

@Component({
	selector: 'lib-help-popover',
	imports: [BalButton, BalPopover, BalPopoverContent, TranslocoDirective],
	templateUrl: './help-popover.component.html'
})
export class HelpPopoverComponent {
	readonly text = input.required<string>();
}
