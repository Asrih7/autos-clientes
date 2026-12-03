import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { BalButton, BalCard, BalCardContent, BalCheckbox, BalField, BalFieldControl, BalFieldMessage, parseCustomEvent } from '@baloise/ds-angular';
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
	imports: [BalButton, BalCard, BalCardContent, BalCheckbox, BalField, BalFieldControl, BalFieldMessage, DatosPersonaComponent, TranslocoDirective],
	templateUrl: './step-p15-datos-personales-v2.component.html',
	styleUrl: './step-p15-datos-personales-v2.component.scss'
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

	protected actualizarPrivacidad(event: Event): void {
		this.actualizarDatos({ ...this.datos(), privacidadAceptada: Boolean(parseCustomEvent(event)) });
	}

	private focusPrivacyCheckbox(): void {
		(document.querySelector('bal-checkbox[name="privacidadAceptada"]') as HTMLElement | null)?.focus();
	}

}
