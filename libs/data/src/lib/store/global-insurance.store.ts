import { Injectable, computed, Signal, inject, effect, signal } from '@angular/core';
import { IGlobalInsuranceStore, WorkflowType } from '../models/insurance-store.interface';
import { VehiculosSelectionStore } from './vehiculo-selection.store';
import { ProduccionStore } from './produccion.store';
import { PrimasYCoberturasStore } from './primas-y-coberturas.store';
import { TuClienteStore } from './tu-cliente.store';
import { ConductoresStore } from './conductores.store';
import { DatosContratacionStore } from './datos-contratacion.store';
import { ViewSelectedType } from '../models/primas-y-coberturas.model';
import { ProyectoRecuperadoDto } from '../dtos/proyecto-recuperado.dto';
import { ProvinciasPorCodigo } from '../dtos/provincia.dto';
import { mapProyectoResponseToStates } from '../mappers/gestion-proyecto-reverse/proyecto-recuperado.mapper';
import { mapSimulationToFlowStates } from '../mappers/simulacion-recuperada.mapper';
import { RecoveryTarget, resolveRecoveryTarget } from '../mappers/gestion-proyecto-reverse/recovery-target.resolver';
import { EstadoProyecto } from '../models/recuperacion-proyectos-view.model';
import { FLOW_STORAGE_KEY, SimulationSnapshot } from '../models/insurance-session.model';

@Injectable({
	providedIn: 'root'
})
export class GlobalInsuranceStore implements IGlobalInsuranceStore {
	private readonly clienteStore = inject(TuClienteStore);
	private readonly vehiculosStore = inject(VehiculosSelectionStore);
	private readonly conductoresStore = inject(ConductoresStore);
	private readonly primasYCoberturasStore = inject(PrimasYCoberturasStore);
	private readonly produccionStore = inject(ProduccionStore);
	private readonly datosContratacionStore = inject(DatosContratacionStore);

	private isRestoring = false;

	private readonly modeSignal = signal<'COTIZACION' | 'SIMULACION'>('COTIZACION');
	public readonly operationalMode = this.modeSignal.asReadonly();

	private readonly recoveredProjectIdSignal = signal<number | null>(null);
	public readonly recoveredProjectId = this.recoveredProjectIdSignal.asReadonly();

	public readonly workflow: Signal<WorkflowType> = computed(() => {
		if (this.modeSignal() === 'SIMULACION') return 'SIMULACION';
		return this.recoveredProjectIdSignal() !== null ? 'RECUPERACION_PROYECTO' : 'COTIZACION';
	});

	// Waterfall completion signals
	public readonly isClienteComplete: Signal<boolean> = computed(() => this.clienteStore.isComplete());
	public readonly isVehiculoComplete: Signal<boolean> = computed(
		() => this.isClienteComplete() && this.vehiculosStore.isComplete()
	);
	public readonly isConductoresComplete: Signal<boolean> = computed(
		() => this.isVehiculoComplete() && this.conductoresStore.isComplete()
	);
	public readonly isPrimasCoberturasComplete: Signal<boolean> = computed(
		() => this.isConductoresComplete() && this.primasYCoberturasStore.isComplete()
	);
	public readonly isDatosContratacionComplete: Signal<boolean> = computed(
		() => this.isPrimasCoberturasComplete() && this.datosContratacionStore.isComplete()
	);
	public readonly isFinalFlowComplete: Signal<boolean> = computed(
		() => this.isPrimasCoberturasComplete() && this.produccionStore.isComplete()
	);

	public readonly primasDisableMainActions: Signal<boolean> = computed(() =>
		this.primasYCoberturasStore.disableMainActions()
	);

	public readonly produccionViewSelected: Signal<ViewSelectedType | null> = computed(
		() => this.primasYCoberturasStore.state().viewSelected
	);

	constructor() {
		// 1. Load existing state from storage first
		this.loadStateFromSession();

		// 2. Keep storage synced reactively without accidentally wiping data on load
		effect(() => {
			if (this.isRestoring) return;

			const flowSnapshot = this.createFlowSnapshot();

			// Only delete storage if ALL core wizard store states are cleared/empty
			const isFullyEmpty =
				!flowSnapshot.cliente && !flowSnapshot.vehiculo && !flowSnapshot.conductores && !flowSnapshot.primasCoberturas;

			if (isFullyEmpty) {
				sessionStorage.removeItem(FLOW_STORAGE_KEY);
				return;
			}

			// Save the state snapshot cleanly (Excluding transversal data configuration metrics)
			sessionStorage.setItem(FLOW_STORAGE_KEY, JSON.stringify(flowSnapshot));
		});
	}

	public setOperationalMode(mode: 'COTIZACION' | 'SIMULACION'): void {
		this.modeSignal.set(mode);
	}

	/**
	 * Atomically replaces the wizard state with a recovered project and returns where it should land.
	 * On failure every store is reset so no half-hydrated wizard remains.
	 */
	public hydrateFromRestoredProject(
		restoredProject: ProyectoRecuperadoDto,
		estado: EstadoProyecto,
		provincias?: ProvinciasPorCodigo
	): RecoveryTarget {
		if (!restoredProject) throw new Error('Recovered project payload is empty');

		try {
			this.isRestoring = true;
			const mappedStates = mapProyectoResponseToStates(restoredProject, provincias);

			this.resetStores();

			this.clienteStore.updateData(mappedStates.cliente);
			this.vehiculosStore.updateData(mappedStates.vehiculo);
			this.conductoresStore.updateData(mappedStates.conductores);
			this.primasYCoberturasStore.updateData(mappedStates.coberturas);

			const target = resolveRecoveryTarget(estado);

			if (target.viewSelected) {
				this.primasYCoberturasStore.updateData({ viewSelected: target.viewSelected });
			}

			this.recoveredProjectIdSignal.set(restoredProject.identificadorEmision ?? null);
			this.modeSignal.set(target.mode);
			this.persistCurrentState();

			return target;
		} catch (error) {
			console.error('Failed to map and hydrate application state:', error);
			this.resetStores();
			sessionStorage.removeItem(FLOW_STORAGE_KEY);
			throw error;
		} finally {
			this.isRestoring = false;
		}
	}

	private resetStores(): void {
		this.clienteStore.clear();
		this.vehiculosStore.clear();
		this.conductoresStore.clear();
		this.primasYCoberturasStore.clear();
		this.produccionStore.clear();
		this.datosContratacionStore.clear();
		this.recoveredProjectIdSignal.set(null);
		this.modeSignal.set('COTIZACION');
	}

	public clearSessionAfterPurchase(): void {
		sessionStorage.removeItem(FLOW_STORAGE_KEY);
		this.clienteStore.clear();
		this.vehiculosStore.clear();
		this.conductoresStore.clear();
		this.primasYCoberturasStore.clear();
		this.produccionStore.clear();
		this.datosContratacionStore.clear();
		this.recoveredProjectIdSignal.set(null);
		this.modeSignal.set('COTIZACION');
	}

	private createFlowSnapshot() {
		return {
			mode: this.modeSignal(),
			recoveredProjectId: this.recoveredProjectIdSignal(),
			cliente: this.clienteStore.state(),
			vehiculo: this.vehiculosStore.state(),
			conductores: this.conductoresStore.state(),
			primasCoberturas: this.primasYCoberturasStore.state(),
			produccion: this.produccionStore.state(),
			datosContratacion: this.datosContratacionStore.state()
		};
	}

	private loadStateFromSession(): void {
		const saved = sessionStorage.getItem(FLOW_STORAGE_KEY);
		if (!saved) return;
		try {
			this.isRestoring = true;
			const parsed = JSON.parse(saved);

			if (parsed.mode) this.modeSignal.set(parsed.mode);
			this.recoveredProjectIdSignal.set(parsed.recoveredProjectId ?? null);
			// Un snapshot anterior guardaba los datos del cliente planos, sin tomador: no se puede restaurar.
			if (parsed.cliente?.tomador) this.clienteStore.updateData(parsed.cliente);
			if (parsed.vehiculo) this.vehiculosStore.updateData(parsed.vehiculo);
			if (parsed.conductores) this.conductoresStore.updateData(parsed.conductores);
			if (parsed.primasCoberturas) this.primasYCoberturasStore.restoreData(parsed.primasCoberturas);
			if (parsed.produccion) this.produccionStore.updateData(parsed.produccion);
			if (parsed.datosContratacion) this.datosContratacionStore.updateData(parsed.datosContratacion);
		} catch (e) {
			console.error('State Restoration Error:', e);
		} finally {
			this.isRestoring = false;
		}
	}

	public hydrateFromSimulation(simulation: SimulationSnapshot): void {
		if (!simulation) return;

		try {
			this.isRestoring = true;

			const mappedStates = mapSimulationToFlowStates(simulation);

			this.clienteStore.updateData(mappedStates.cliente);
			this.vehiculosStore.updateData(mappedStates.vehiculo);
			this.conductoresStore.updateData(mappedStates.conductores);

			// Estas secciones no forman parte de la simulación.
			this.primasYCoberturasStore.clear();
			this.produccionStore.clear();
			this.datosContratacionStore.clear();

			this.modeSignal.set('COTIZACION');
			this.recoveredProjectIdSignal.set(null);

			// Persistencia explícita para no depender únicamente del effect
			this.persistCurrentState();
		} catch (error) {
			console.error('Failed to hydrate quotation from simulation:', error);

			throw error;
		} finally {
			this.isRestoring = false;
		}
	}

	private persistCurrentState(): void {
		if (typeof sessionStorage === 'undefined') return;

		try {
			sessionStorage.setItem(FLOW_STORAGE_KEY, JSON.stringify(this.createFlowSnapshot()));
		} catch (error) {
			console.error('Flow State Persistence Error:', error);

			throw error;
		}
	}
}
