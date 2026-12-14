import { Component, computed, input, output } from '@angular/core';
import {
	BalCheckbox,
	BalField,
	BalFieldControl,
	BalFieldLabel,
	BalHeading,
	BalInput,
	BalSelect,
	BalSelectOption
} from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { isOptionalPhoneValid } from '@mnv-autos/data';
import type { CamposContratacionPersona, IntervinienteContratacion } from '@mnv-autos/data';
import { createEmptyDireccion, createEmptyTelefono } from '@mnv-autos/shared';
import type { DropdownOption } from '@mnv-autos/shared';
import { DireccionClienteComponent, PhoneNumberFieldComponent } from '@mnv-autos/ui';
import type { DireccionUiState, PhoneNumberValue } from '@mnv-autos/ui';
import type { CountryCode } from 'libphonenumber-js';

type CampoPersona = 'nombre' | 'primerApellido' | 'segundoApellido';

@Component({
	selector: 'lib-interviniente-contratacion',
	imports: [
		TranslocoDirective,
		BalCheckbox,
		BalField,
		BalFieldControl,
		BalFieldLabel,
		BalHeading,
		BalInput,
		BalSelect,
		BalSelectOption,
		DireccionClienteComponent,
		PhoneNumberFieldComponent
	],
	templateUrl: './interviniente-contratacion.component.html'
})
export class IntervinienteContratacionComponent {
	readonly interviniente = input.required<IntervinienteContratacion>();
	readonly tratamientos = input<readonly DropdownOption[]>([]);

	readonly intervinienteChange = output<Partial<CamposContratacionPersona>>();

	// Los datos de contratación son opcionales en `Person`: se muestran vacíos mientras no se informan.
	protected readonly persona = computed(() => this.interviniente().persona);
	protected readonly telefono = computed(() => this.persona().telefono ?? createEmptyTelefono());
	protected readonly direccion = computed(() => this.persona().direccion ?? createEmptyDireccion());
	protected readonly mismaDireccionTomador = computed(() => this.persona().mismaDireccionTomador ?? true);
	/** Clave de traducción del rol (`roles.*` / `roles_min.*`). */
	protected readonly rolKey = computed(() => {
		switch (this.interviniente().slot.rol) {
			case 'propietario':
				return 'PROPIETARIO';
			case 'conductorHabitual':
				return 'CONDUCTOR_HABITUAL';
			case 'conductorOcasional':
				return 'CONDUCTOR_OCASIONAL';
		}
	});

	protected readonly paisTelefono = computed(() => this.telefono().countryIso as CountryCode | null);
	protected readonly telefonoInvalido = computed(() => {
		const { nationalNumber, countryIso } = this.telefono();
		return !isOptionalPhoneValid(nationalNumber, countryIso as CountryCode | null);
	});

	protected onTratamiento(event: Event): void {
		this.intervinienteChange.emit({ tratamiento: String((event as CustomEvent).detail ?? '') || null });
	}

	protected onPersona(campo: CampoPersona, event: Event): void {
		this.intervinienteChange.emit({ [campo]: String((event as CustomEvent).detail ?? '') });
	}

	protected onTelefono(value: PhoneNumberValue): void {
		this.intervinienteChange.emit({ telefono: value });
	}

	protected onMismaDireccion(event: Event): void {
		this.intervinienteChange.emit({ mismaDireccionTomador: !!(event as CustomEvent).detail });
	}

	protected onDireccionChange(patch: Partial<DireccionUiState>): void {
		this.intervinienteChange.emit({ direccion: { ...this.direccion(), ...patch } });
	}
}
