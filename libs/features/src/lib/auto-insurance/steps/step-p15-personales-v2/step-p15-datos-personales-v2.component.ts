import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { DsButton, DsCard, DsCardContent, DsCheckbox, DsCheckboxGroup } from '@helvetia-design/angular';
import type { DsCheckboxCustomEvent } from '@helvetia-design/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { InsuranceNavigationService } from '@mnv-autos-clientes/core';
import { CorePersistenceStore } from '@mnv-autos-clientes/data';
import {
	DatosPersona,
	DatosPersonaField,
	normalizarTelefonoMovil,
	validarDatosPersona
} from '@mnv-autos-clientes/shared';
import { DatosPersonaComponent } from '@mnv-autos-clientes/ui';

@Component({
	selector: 'lib-step-p15-datos-personales-v2',
	host: { class: 'w-full' },
	imports: [DsButton, DsCard, DsCardContent, DsCheckbox, DsCheckboxGroup, DatosPersonaComponent, TranslocoDirective],
	templateUrl: './step-p15-datos-personales-v2.component.html'
})
export class StepP15DatosPersonalesV2Component {
	private readonly navigation = inject(InsuranceNavigationService);
	private readonly coreStore = inject(CorePersistenceStore);

	protected readonly camposVisibles: readonly DatosPersonaField[] = ['telefonoMovil', 'email'];
	
	protected readonly datos = signal<DatosPersona>(this.coreStore.datosFormularioActivo());
	protected readonly mostrarErrores = signal(false);
	protected readonly formularioValido = signal(false);
	protected readonly privacidadInvalida = computed(() => this.mostrarErrores() && !this.datos().privacidadAceptada);
	private readonly datosPersonaComponent = viewChild(DatosPersonaComponent);

	protected actualizarDatos(datos: DatosPersona): void {
		this.datos.set(datos);
		
		this.coreStore.updateGlobalSlice((state) => ({
			...state,
			datosFormularioActivo: {
				...state.datosFormularioActivo,
				...datos
			}
		}));
	}

	protected avanzar(): void {
		this.mostrarErrores.set(true);
		const datosNormalizados = {
			...this.datos(),
			telefonoMovil: normalizarTelefonoMovil(this.datos().telefonoMovil),
			email: this.datos().email.trim()
		};
		this.actualizarDatos(datosNormalizados);
		const formularioDatosValido = validarDatosPersona(datosNormalizados, this.camposVisibles).valido;
		const politicaPrivacidadValida = datosNormalizados.privacidadAceptada;
		const valido = formularioDatosValido && politicaPrivacidadValida;
		this.formularioValido.set(valido);

		if (valido) {
			this.navigation.next();
			return;
		}

		queueMicrotask(() => {
			if (!formularioDatosValido) {
				this.datosPersonaComponent()?.focusFirstInvalidField();
			} else {
				this.focusPrivacyCheckbox();
			}
		});
	}

	protected actualizarPrivacidad(event: DsCheckboxCustomEvent<boolean>): void {
		this.actualizarDatos({ ...this.datos(), privacidadAceptada: Boolean(event.detail) });
	}

	private focusPrivacyCheckbox(): void {
		(document.querySelector('ds-checkbox-group[name="privacidadAceptada"] ds-checkbox') as HTMLElement | null)?.focus();
	}

}
