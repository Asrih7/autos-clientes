import { DOCUMENT } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
	BalButton,
	BalCard,
	BalCardContent,
	BalField,
	BalFieldControl,
	BalFieldLabel,
	BalFieldMessage,
	BalHeading,
	BalInput
} from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';
import {
	GlobalInsuranceStore,
	GoogleAutocompleteService,
	GuardarProyectoStore,
	isOptionalEmailValid,
	isOptionalPhoneValid,
	SimulacionStore,
	TuClienteStore
} from '@mnv-autos/data';
import { DOCUMENT_TYPES, esEmpresa, NATIONALITIES } from '@mnv-autos/shared';
import {
	DatosPersonalesComponent,
	DatosPersonalesUiState,
	fromDatosPersonalesUi,
	toDatosPersonalesUi,
	UI_AUTOCOMPLETE_ENGINE
} from '@mnv-autos/ui';
import { ComunicacionesComponent } from '../comunicaciones/comunicaciones.component';
import { ProyectoGuardadoComponent } from './proyecto-guardado/proyecto-guardado.component';

@Component({
	selector: 'lib-guardar-proyecto',
	imports: [
		BalButton,
		BalCard,
		BalCardContent,
		BalField,
		BalFieldControl,
		BalFieldLabel,
		BalFieldMessage,
		BalHeading,
		BalInput,
		ComunicacionesComponent,
		DatosPersonalesComponent,
		ProyectoGuardadoComponent,
		TranslocoDirective
	],
	templateUrl: './guardar-proyecto.component.html',
	styleUrl: './guardar-proyecto.component.scss',
	providers: [
		{
			provide: UI_AUTOCOMPLETE_ENGINE,
			useExisting: GoogleAutocompleteService
		}
	]
})
export class GuardarProyectoComponent {
	private readonly document = inject(DOCUMENT);
	private readonly router = inject(Router);

	protected readonly store = inject(GuardarProyectoStore);
	protected readonly globalStore = inject(GlobalInsuranceStore);
	protected readonly clienteStore = inject(TuClienteStore);
	protected readonly nombreCliente = computed(() => {
		const cliente = this.clienteStore.tomador();
		const nombreCompleto = [cliente.nombre, cliente.primerApellido, cliente.segundoApellido]
			.filter((parte): parte is string => !!parte?.trim())
			.join(' ');
		const razonSocial = cliente.razonSocial?.trim();
		return (esEmpresa(cliente.documento) ? razonSocial || nombreCompleto : nombreCompleto || razonSocial) || '—';
	});
	protected readonly simulacionStore = inject(SimulacionStore);
	protected readonly datosPersonales = computed(() =>
		toDatosPersonalesUi(
			this.globalStore.workflow() === 'SIMULACION' ? this.simulacionStore.stateCliente().tomador : this.clienteStore.tomador()
		)
	);

	protected readonly submitted = signal(false);
	protected readonly documentTypes = DOCUMENT_TYPES;
	protected readonly nationalities = NATIONALITIES;

	protected guardarProyecto(): void {
		this.submitted.set(true);

		const state = this.store.state();
		if (
			!state?.nombreProyecto.trim() ||
			!isOptionalEmailValid(state.comunicaciones.correoElectronico) ||
			!isOptionalPhoneValid(state.comunicaciones.telefono, state.comunicaciones.telefonoPais)
		) {
			return;
		}

		this.store.guardarProyecto();
	}

	protected imprimir(): void {
		this.document.defaultView?.print();
	}

	protected volver(): void {
		void this.router.navigate(['/primas-y-coberturas']);
	}

	protected nuevoPresupuesto(): void {
		this.globalStore.clearSessionAfterPurchase();
		void this.router.navigate(['/tu-cliente']);
	}

	protected onDatosPersonalesChange(updatedFields: Partial<DatosPersonalesUiState>): void {
		const cambios = fromDatosPersonalesUi(updatedFields);

		if (this.globalStore.workflow() === 'SIMULACION') {
			this.simulacionStore.updateTomadorCliente(cambios);
		} else {
			this.clienteStore.updateTomador(cambios);
		}
	}

	protected irAlListado(): void {
		void this.router.navigate(['/recuperar-proyectos']);
	}
}
