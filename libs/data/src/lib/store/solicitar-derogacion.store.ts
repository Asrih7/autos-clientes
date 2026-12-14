import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { NotificationBusService } from '@mnv-autos/shared';
import {
	ComunicacionesState,
	createEmptySolicitarDerogacionState,
	SolicitarDerogacionStateData
} from '../models/produccion.model';
import { IPageStore } from '../models/page-store.interface';
import { DerogacionRequestDto } from '../dtos/gestion-proyecto-request.dto';
import { SolicitarDerogacionResponse } from '../dtos/guardar-proyecto.dto';
import { mapToDerogacionRequest } from '../mappers/gestion-proyecto-engine/gestion-proyecto.mapper';
import { ConductoresStore } from './conductores.store';
import { ConfiguracionTransversalStore } from './configuration-transversal.store';
import { PrimasYCoberturasStore } from './primas-y-coberturas.store';
import { TuClienteStore } from './tu-cliente.store';
import { VehiculosSelectionStore } from './vehiculo-selection.store';
import { ProduccionApiService } from '../services/api/produccion-api.service';

@Injectable({ providedIn: 'root' })
export class SolicitarDerogacionStore implements IPageStore<SolicitarDerogacionStateData> {
	private readonly destroyRef = inject(DestroyRef);
	private readonly apiService = inject(ProduccionApiService);
	private readonly notificationBus = inject(NotificationBusService);

	// Cross-slice core store dependencies for payload construction
	private readonly clienteStore = inject(TuClienteStore);
	private readonly vehiculoStore = inject(VehiculosSelectionStore);
	private readonly conductoresStore = inject(ConductoresStore);
	private readonly configuracionStore = inject(ConfiguracionTransversalStore);
	private readonly coberturasStore = inject(PrimasYCoberturasStore);

	// Signals
	private readonly _state = signal<SolicitarDerogacionStateData | null>(null);
	private readonly _isSubmitting = signal<boolean>(false);

	// Read-only reactive views
	public readonly state = this._state.asReadonly();
	public readonly isSubmitting = this._isSubmitting.asReadonly();
	public readonly isComplete = computed(() => {
		const currentState = this._state();
		return !!currentState && !!currentState.notasDerogacion.trim();
	});

	public initializeData(initialState: SolicitarDerogacionStateData): void {
		if (this._state()) return;
		this._state.set(initialState);
	}

	public updateData(updated: Partial<SolicitarDerogacionStateData>): void {
		this._state.update((current) => ({ ...(current ?? createEmptySolicitarDerogacionState()), ...updated }));
	}

	public updateComunicaciones(updated: Partial<ComunicacionesState>): void {
		this._state.update((current) => {
			const baseState = current ?? createEmptySolicitarDerogacionState();
			return { ...baseState, comunicaciones: { ...baseState.comunicaciones, ...updated } };
		});
	}

	public solicitarDerogacion(onSuccessCallback: (response: SolicitarDerogacionResponse) => void): void {
		if (this._isSubmitting()) return;

		const currentState = this._state();
		if (!currentState || !currentState.notasDerogacion.trim()) {
			return;
		}

		const transversalSnapshot = this.configuracionStore.datosConfiguracionTransversal();
		if (!transversalSnapshot) {
			this.notificationBus.emit(
				'No se ha podido iniciar el proceso de emisión. Inténtalo de nuevo.',
				'error',
				undefined,
				false
			);
			return;
		}

		this._isSubmitting.set(true);

		const payload: DerogacionRequestDto = mapToDerogacionRequest({
			cliente: this.clienteStore.state(),
			vehiculo: this.vehiculoStore.state(),
			conductores: this.conductoresStore.state(),
			coberturas: this.coberturasStore.state(),
			transversal: transversalSnapshot,
			argumentacionComercial: currentState.notasDerogacion.trim(),
			idioma: currentState.comunicaciones?.idioma
		});

		this.apiService
			.solicitarDerogacion(payload)
			.pipe(
				finalize(() => this._isSubmitting.set(false)),
				takeUntilDestroyed(this.destroyRef)
			)
			.subscribe({
				next: (response) => {
					onSuccessCallback(response);
				},
				error: (err) => {
					console.error('Derogation transaction request failed:', err);
					this.notificationBus.emit(
						err?.message || 'features.produccion.derogaciones.errors.solicitar_generico',
						'error',
						undefined,
						!err?.message
					);
				}
			});
	}

	public clear(): void {
		this._state.set(null);
		this._isSubmitting.set(false);
	}
}
