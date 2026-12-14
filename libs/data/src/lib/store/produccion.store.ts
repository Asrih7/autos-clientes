import { Injectable, signal, computed, Signal, inject } from '@angular/core';
import { IPageStore } from '../models/page-store.interface';
import {
	createInitialProduccionStateData,
	ProduccionStateData,
} from '../models/produccion-state.model';
import { EmisionContratarStore } from './emision-contratar.store';
import { GuardarProyectoStore } from './guardar-proyecto.store';
import { SolicitarDerogacionStore } from './solicitar-derogacion.store';
import { PrimasYCoberturasStore } from './primas-y-coberturas.store';

@Injectable({ providedIn: 'root' })
export class ProduccionStore implements IPageStore<ProduccionStateData> {

	private readonly emisionContratarStore = inject(EmisionContratarStore);
	private readonly guardarProyectoStore = inject(GuardarProyectoStore);
	private readonly derogacionesStore = inject(SolicitarDerogacionStore);
	private readonly coberturasStore = inject(PrimasYCoberturasStore);

	private readonly _state = signal<ProduccionStateData>(createInitialProduccionStateData());
	public readonly state = this._state.asReadonly();

	public readonly isComplete: Signal<boolean> = computed(() => {
		const coberturasState = this.coberturasStore.state();
		if (!coberturasState) return false;

		switch (coberturasState.viewSelected) {
			case 'RESUMEN':
				return this.emisionContratarStore.isComplete();

			case 'GUARDAR_PROYECTO':
				return this.guardarProyectoStore.isComplete();

			case 'DEROGACIONES':
				return this.derogacionesStore.isComplete();

			default:
				return false;
		}
	});

	public updateData(updated: Partial<ProduccionStateData>): void {
		this._state.update((current) => ({
			...(current ?? createInitialProduccionStateData()),
			...updated
		}));
	}

	public clear(): void {
		this._state.set(createInitialProduccionStateData());
		this.emisionContratarStore.clear();
		this.guardarProyectoStore.clear();
		this.derogacionesStore.clear();
	}
}
