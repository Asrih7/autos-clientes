import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { NotificationBusService } from '@mnv-autos/shared';
import {
	ComunicacionesState,
	createEmptyGuardarProyectoState,
	GuardarProyectoStateData
} from '../models/produccion.model';
import { IPageStore } from '../models/page-store.interface';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { GuardarProyectoErrorResponse, GuardarProyectoResponse } from '../dtos/guardar-proyecto.dto';
import { mapToGuardarProyectoRequest } from '../mappers/gestion-proyecto-engine/gestion-proyecto.mapper';
import { isOptionalEmailValid, isOptionalPhoneValid } from '../validators/comunicaciones.validator';
import { ConductoresStore } from './conductores.store';
import { ConfiguracionTransversalStore } from './configuration-transversal.store';
import { PrimasYCoberturasStore } from './primas-y-coberturas.store';
import { TuClienteStore } from './tu-cliente.store';
import { VehiculosSelectionStore } from './vehiculo-selection.store';
import { HttpErrorResponse } from '@angular/common/http';
import { ProduccionApiService } from '../services/api/produccion-api.service';

@Injectable({ providedIn: 'root' })
export class GuardarProyectoStore implements IPageStore<GuardarProyectoStateData> {
	private readonly destroyRef = inject(DestroyRef);
	private readonly api = inject(ProduccionApiService);
	private readonly notificationBus = inject(NotificationBusService);

	// Cross-slice core store dependencies
	private readonly clienteStore = inject(TuClienteStore);
	private readonly vehiculoStore = inject(VehiculosSelectionStore);
	private readonly conductoresStore = inject(ConductoresStore);
	private readonly configuracionStore = inject(ConfiguracionTransversalStore);
	private readonly primasStore = inject(PrimasYCoberturasStore);

	// Signals
	private readonly _state = signal<GuardarProyectoStateData | null>(null);
	private readonly _isSaving = signal<boolean>(false);
	private readonly _savedQuote = signal<GuardarProyectoResponse | null>(null);
	private readonly _savedAt = signal<Date | null>(null);

	// Read-only reactive properties
	public readonly state = this._state.asReadonly();
	public readonly isSaving = this._isSaving.asReadonly();
	public readonly savedQuote = this._savedQuote.asReadonly();
	public readonly savedAt = this._savedAt.asReadonly();
	public readonly isComplete = computed(() => !!this._state()?.nombreProyecto.trim());

	public initializeData(initialState: GuardarProyectoStateData): void {
		if (this._state()) return;
		this._state.set(initialState);
	}

	public updateData(updated: Partial<GuardarProyectoStateData>): void {
		this._state.update((current) => ({ ...(current ?? createEmptyGuardarProyectoState()), ...updated }));
	}

	public updateComunicaciones(updated: Partial<ComunicacionesState>): void {
		this._state.update((current) => {
			const baseState = current ?? createEmptyGuardarProyectoState();
			return { ...baseState, comunicaciones: { ...baseState.comunicaciones, ...updated } };
		});
	}

	public guardarProyecto(): void {
		if (this._isSaving()) return;

		const currentState = this._state();
		if (
			!currentState?.nombreProyecto.trim() ||
			!isOptionalEmailValid(currentState.comunicaciones.correoElectronico) ||
			!isOptionalPhoneValid(currentState.comunicaciones.telefono, currentState.comunicaciones.telefonoPais)
		) {
			return;
		}

		const normalizedName = currentState.nombreProyecto.trim();
		this.updateData({ nombreProyecto: normalizedName });

		const configuracion = this.configuracionStore.datosConfiguracionTransversal();
		if (!configuracion) {
			this.notificationBus.emit(
				'No se ha podido iniciar el proceso de emisión. Inténtalo de nuevo.',
				'error',
				undefined,
				false
			);
			return;
		}

		const request = mapToGuardarProyectoRequest({
			cliente: this.clienteStore.state(),
			vehiculo: this.vehiculoStore.state(),
			conductores: this.conductoresStore.state(),
			produccion: { ...currentState, nombreProyecto: normalizedName },
			transversal: configuracion,
			coberturas: this.primasStore.state()
		});

		this._isSaving.set(true);

		this.api
			.guardarProyecto(request)
			.pipe(
				finalize(() => this._isSaving.set(false)),
				takeUntilDestroyed(this.destroyRef)
			)
			.subscribe({
				next: (response) => {
					this._savedAt.set(new Date());
					this._savedQuote.set(response);
				},
				error: (error: unknown) => this.notifySaveError(error)
			});
	}

	public clear(): void {
		this._state.set(null);
		this._savedQuote.set(null);
		this._savedAt.set(null);
		this._isSaving.set(false);
	}

	private notifySaveError(error: unknown): void {
		const backendMessage = extractBackendMessage(error);
		this.notificationBus.emit(
			backendMessage ?? 'features.produccion.errors.guardar_generico',
			'error',
			undefined,
			backendMessage === null
		);
	}
}

export function extractBackendMessage(error: unknown): string | null {
	if (!(error instanceof HttpErrorResponse)) return null;

	const body: unknown = error.error;
	if (typeof body !== 'object' || body === null) return null;

	const response = body as GuardarProyectoErrorResponse;
	const message = response.header?.error?.message?.trim();
	return message || null;
}
