import { computed, DestroyRef, inject, Injectable, signal, Signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NotificationBusService } from '@mnv-autos/shared';
import { ContratarRequestDto } from '../dtos/gestion-proyecto-request.dto';
import { GestionProyectoResponseDto } from '../dtos/gestion-proyecto-response.dto';
import { mapToContratarRequest } from '../mappers/gestion-proyecto-engine/gestion-proyecto.mapper';
import { DatosConfiguracionTransversal } from '../models/configuracion.model';
import { IPageStore } from '../models/page-store.interface';
import { ProduccionApiService } from '../services/api/produccion-api.service';
import { ConductoresStore } from './conductores.store';
import { PrimasYCoberturasStore } from './primas-y-coberturas.store';
import { TuClienteStore } from './tu-cliente.store';
import { VehiculosSelectionStore } from './vehiculo-selection.store';

export interface EmisionContratarState {
	// Unique transaction confirmation ID or policy reference returned upon checkout success.
	identificadorCotizacion: number | null;
	isSubmitting: boolean;
	errorMsg: string | null;
}

@Injectable({ providedIn: 'root' })
export class EmisionContratarStore implements IPageStore<EmisionContratarState> {
	private readonly apiService = inject(ProduccionApiService);
	private readonly destroyRef = inject(DestroyRef);
	private readonly notificationBus = inject(NotificationBusService);

	// Injections for cross-tab multi-store state payload aggregation
	private readonly clienteStore = inject(TuClienteStore);
	private readonly vehiculoStore = inject(VehiculosSelectionStore);
	private readonly conductoresStore = inject(ConductoresStore);
	private readonly coberturasStore = inject(PrimasYCoberturasStore);

	private readonly _state = signal<EmisionContratarState>({
		identificadorCotizacion: null,
		isSubmitting: false,
		errorMsg: null
	});

	public readonly state = this._state.asReadonly();

	public readonly isComplete: Signal<boolean> = computed(() => {
		return !!this.state().identificadorCotizacion;
	});

	public updateData(updated: Partial<EmisionContratarState>): void {
		this._state.update((current) => ({
			identificadorCotizacion: current?.identificadorCotizacion ?? null,
			isSubmitting: current?.isSubmitting ?? false,
			errorMsg: current?.errorMsg ?? null,
			...updated
		}));
	}

	public procesarContratacion(
		formValue: { metodoPago: string; iban: string; idioma?: string },
		transversalSnapshot: DatosConfiguracionTransversal,
		onSuccessCallback: (response: GestionProyectoResponseDto) => void
	): void {
		this.updateData({ isSubmitting: true, errorMsg: null });

		const payload: ContratarRequestDto = mapToContratarRequest({
			cliente: this.clienteStore.state(),
			vehiculo: this.vehiculoStore.state(),
			conductores: this.conductoresStore.state(),
			coberturas: this.coberturasStore.state(),
			transversal: transversalSnapshot,
			formValue: formValue
		});

		this.apiService
			.contratar(payload)
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: (response) => {
					this.updateData({
						isSubmitting: false,
						identificadorCotizacion: response?.identificadorCotizacion
					});
					this.notificationBus.emit(
						'features.produccion.resumen.notification_messages.success_200',
						'success',
						3000,
						true
					);
					onSuccessCallback(response);
				},
				error: (err) => {
					this.notificationBus.emit(
						'features.produccion.resumen.notification_messages.generic_error',
						'error',
						undefined,
						true
					);
					this.updateData({
						isSubmitting: false,
						errorMsg: err?.message || 'ERROR_POLICY_ISSUANCE'
					});
				}
			});
	}

	public clear(): void {
		this._state.set({ identificadorCotizacion: null, isSubmitting: false, errorMsg: null });
	}
}
