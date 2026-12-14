import { Component, computed, input, output } from '@angular/core';
import {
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
import { isOptionalEmailValid, isOptionalPhoneValid } from '@mnv-autos/data';
import type { CamposContratacionTomador } from '@mnv-autos/data';
import { createEmptyTelefono, esEmpresa } from '@mnv-autos/shared';
import type { DropdownOption, Person } from '@mnv-autos/shared';
import { PhoneNumberFieldComponent } from '@mnv-autos/ui';
import type { PhoneNumberValue } from '@mnv-autos/ui';
import type { CountryCode } from 'libphonenumber-js';

type CampoCliente = 'nombre' | 'primerApellido' | 'segundoApellido' | 'razonSocial';

@Component({
	selector: 'lib-tomador-contratacion',
	imports: [
		TranslocoDirective,
		BalField,
		BalFieldControl,
		BalFieldLabel,
		BalFieldMessage,
		BalHeading,
		BalInput,
		BalSelect,
		BalSelectOption,
		PhoneNumberFieldComponent
	],
	templateUrl: './tomador-contratacion.component.html'
})
export class TomadorContratacionComponent {
	/** El tomador (el cliente). Aquí solo se editan los datos de `CamposContratacionTomador`. */
	readonly tomador = input.required<Person>();
	readonly tratamientos = input<readonly DropdownOption[]>([]);
	readonly idiomas = input<readonly DropdownOption[]>([]);

	readonly tomadorChange = output<Partial<CamposContratacionTomador>>();

	protected readonly esEmpresa = computed(() => esEmpresa(this.tomador().documento));
	protected readonly emailInvalido = computed(() => !isOptionalEmailValid(this.tomador().correoElectronico ?? ''));
	protected readonly telefonoInvalido = computed(() => {
		const { nationalNumber, countryIso } = this.tomador().telefono ?? createEmptyTelefono();
		return !isOptionalPhoneValid(nationalNumber, countryIso as CountryCode | null);
	});
	protected readonly paisTelefono = computed(
		() => (this.tomador().telefono ?? createEmptyTelefono()).countryIso as CountryCode | null
	);

	protected onCliente(campo: CampoCliente, event: Event): void {
		this.tomadorChange.emit({ [campo]: String((event as CustomEvent).detail ?? '') });
	}

	protected onTratamiento(event: Event): void {
		this.tomadorChange.emit({ tratamiento: String((event as CustomEvent).detail ?? '') || null });
	}

	protected onEmail(event: Event): void {
		this.tomadorChange.emit({ correoElectronico: String((event as CustomEvent).detail ?? '') });
	}

	protected onTelefono(value: PhoneNumberValue): void {
		this.tomadorChange.emit({ telefono: value });
	}

	protected onIdioma(event: Event): void {
		this.tomadorChange.emit({ idioma: String((event as CustomEvent).detail ?? '') });
	}
}
