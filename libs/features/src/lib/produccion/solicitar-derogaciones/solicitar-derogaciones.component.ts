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
	BalHeading,
	BalTextarea
} from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';
import {
	GlobalInsuranceStore,
	GoogleAutocompleteService,
	isOptionalEmailValid,
	isOptionalPhoneValid,
	SolicitarDerogacionResponse,
	SolicitarDerogacionStore,
	TuClienteStore
} from '@mnv-autos/data';
import { DOCUMENT_TYPES, NATIONALITIES } from '@mnv-autos/shared';
import {
	DatosPersonalesComponent,
	DatosPersonalesUiState,
	DireccionClienteComponent,
	fromDatosPersonalesUi,
	toDatosPersonalesUi,
	UI_AUTOCOMPLETE_ENGINE
} from '@mnv-autos/ui';
import { ComunicacionesComponent } from '../comunicaciones/comunicaciones.component';
import { ResultadoCotizacionComponent } from '../resultado-cotizacion/resultado-cotizacion.component';

@Component({
	selector: 'lib-solicitar-derogaciones',
	imports: [
		BalButton,
		BalCard,
		BalCardContent,
		BalField,
		BalFieldControl,
		BalFieldLabel,
		BalHeading,
		BalTextarea,
		ComunicacionesComponent,
		DatosPersonalesComponent,
		DireccionClienteComponent,
		ResultadoCotizacionComponent,
		TranslocoDirective
	],
	templateUrl: './solicitar-derogaciones.component.html',
	styleUrl: './solicitar-derogaciones.component.scss',
	providers: [
		{
			provide: UI_AUTOCOMPLETE_ENGINE,
			useExisting: GoogleAutocompleteService
		}
	]
})
export class SolicitarDerogacionesComponent {
	private readonly document = inject(DOCUMENT);
	private readonly router = inject(Router);
	private readonly globalStore = inject(GlobalInsuranceStore);
	
	protected readonly store = inject(SolicitarDerogacionStore);
	protected readonly clienteStore = inject(TuClienteStore);
	protected readonly datosPersonales = computed(() => toDatosPersonalesUi(this.clienteStore.tomador()));
	
	protected readonly requestedQuote = signal<SolicitarDerogacionResponse | null>(null);
	protected readonly documentTypes = DOCUMENT_TYPES;
	protected readonly nationalities = NATIONALITIES;

	protected imprimir(): void {
		this.document.defaultView?.print();
	}

	protected volver(): void {
		void this.router.navigate(['/primas-y-coberturas']);
	}

	protected solicitarDerogacion(): void {
		const state = this.store.state();
		if (!state) return;

		if (
			!isOptionalEmailValid(state.comunicaciones.correoElectronico) ||
			!isOptionalPhoneValid(state.comunicaciones.telefono, state.comunicaciones.telefonoPais)
		) {
			return;
		}

		this.store.solicitarDerogacion(() => {
			// Optional success callback mapping or routing rules can execute natively here
		});
	}

	protected nuevoPresupuesto(): void {
		this.globalStore.clearSessionAfterPurchase();
		void this.router.navigate(['/tu-cliente']);
	}

	protected onDatosPersonalesChange(updatedFields: Partial<DatosPersonalesUiState>): void {
		this.clienteStore.updateTomador(fromDatosPersonalesUi(updatedFields));
	}
}
