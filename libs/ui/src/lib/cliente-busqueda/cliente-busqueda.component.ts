import { Component, effect, input, output, signal } from '@angular/core';
import {
	BalCard,
	BalCardContent,
	BalHeading,
	BalField,
	BalFieldLabel,
	BalFieldControl,
	BalInput,
	BalFieldMessage,
	BalButton
} from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { ScrollOnRenderDirective } from '@mnv-autos/shared';

@Component({
	selector: 'lib-cliente-busqueda',
	imports: [
		BalCard,
		BalCardContent,
		BalHeading,
		BalField,
		BalFieldLabel,
		BalFieldControl,
		BalInput,
		BalFieldMessage,
		BalButton,
		TranslocoDirective,
		ScrollOnRenderDirective
	],
	templateUrl: './cliente-busqueda.component.html',
	styleUrl: './cliente-busqueda.component.scss'
})
export class ClienteBusquedaComponent {
	public isSearching = input.required<boolean>();
	public errorMsg = input<string | null>(null);
	public searchClient = output<string | undefined>();
	public preInputValue = input<string | null>();

	protected inputValue = signal('');

	constructor() {
		effect(() => {
			const initialValue = this.preInputValue();

			if (initialValue) {
				this.inputValue.set(initialValue.trim());
			}
		});
	}

	protected onInput(value: string | undefined): void {
		this.inputValue.set((value || '').trim());
	}

	protected onKeyPress(event: CustomEvent<KeyboardEvent>): void {
		const currentVal = this.inputValue();
		if (event.detail?.key === 'Enter' && currentVal) {
			this.searchClient.emit(currentVal);
		}
	}
}
