import { Component, computed, input, output } from '@angular/core';
import {
	BalCard,
	BalCardContent,
	BalCheckbox,
	BalField,
	BalFieldControl,
	BalFieldLabel,
	BalFieldMessage,
	BalHeading,
	BalInput,
	BalSelect,
	BalSelectOption
} from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { ComunicacionesState, isOptionalEmailValid, isOptionalPhoneValid } from '@mnv-autos/data';
import { DropdownOption } from '@mnv-autos/shared';
import { PhoneNumberFieldComponent } from '@mnv-autos/ui';

const COMMUNICATION_LANGUAGES: readonly DropdownOption[] = [
	{ value: 'es', label: 'Español' },
	{ value: 'en', label: 'Inglés' }
];

@Component({
	selector: 'lib-comunicaciones',
	imports: [
		BalCard,
		BalCardContent,
		BalCheckbox,
		BalField,
		BalFieldControl,
		BalFieldLabel,
		BalFieldMessage,
		BalHeading,
		BalInput,
		BalSelect,
		BalSelectOption,
		PhoneNumberFieldComponent,
		TranslocoDirective
	],
	templateUrl: './comunicaciones.component.html',
	styleUrl: './comunicaciones.component.scss'
})
export class ComunicacionesComponent {
	public readonly state = input.required<ComunicacionesState>();
	public readonly comunicacionesChange = output<Partial<ComunicacionesState>>();

	protected readonly languages = COMMUNICATION_LANGUAGES;
	protected readonly emailInvalid = computed(() => {
		return !isOptionalEmailValid(this.state().correoElectronico);
	});
	protected readonly phoneInvalid = computed(() => {
		return !isOptionalPhoneValid(this.state().telefono, this.state().telefonoPais);
	});

	protected onLanguageChange(event: CustomEvent<string | string[] | undefined>): void {
		const rawValue = event.detail;
		const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
		this.comunicacionesChange.emit({ idioma: value ?? '' });
	}
}
