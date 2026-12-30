import { Injectable, signal, computed, effect } from '@angular/core';
import { AutoInsuranceState, INITIAL_INSURANCE_STATE } from '../../models/insurance-state.model';

@Injectable({ providedIn: 'root' })
export class CorePersistenceStore {
	private readonly STORAGE_KEY = 'auto_insurance_wizard_draft';
	private readonly _globalState = signal<AutoInsuranceState>(INITIAL_INSURANCE_STATE);

	readonly globalSnapshot = this._globalState.asReadonly();

	readonly metadata = computed(() => this._globalState().metadata);
	readonly configuracion = computed(() => this._globalState().configuracion);
	readonly datosFormularioActivo = computed(() => this._globalState().datosFormularioActivo);

	constructor() {
		this.loadFromStorage();
		effect(() => {
			sessionStorage.setItem(this.STORAGE_KEY, JSON.stringify(this._globalState()));
		});
	}

	updateGlobalSlice(updater: (state: AutoInsuranceState) => AutoInsuranceState): void {
		this._globalState.update((actual) => {
			const actualizado = updater(actual);
			if (this.haCambiadoLaEntradaTarificable(actual, actualizado)) {
				return {
					...actualizado,
					// El importe mostrado pertenece a la cotizaci\u00f3n anterior. La modalidad se
					// conserva para poder restaurar la selecci\u00f3n si sigue disponible, pero el
					// precio se vuelve a obtener de la nueva respuesta de tarificaci\u00f3n.
					contratacion: { ...actualizado.contratacion, importeModalidadSeleccionada: undefined },
					metadata: { ...actualizado.metadata, requiereRecotizacion: true }
				};
			}
			return actualizado;
		});
	}

	/**
	 * Marca una vuelta desde la parrilla hacia pasos de riesgo. Al regresar a P16
	 * se solicita una cotizaci\u00f3n nueva, incluso si el cambio se ha realizado en un
	 * componente que no actualiza directamente el estado persistente.
	 */
	marcarRecotizacionPendiente(): void {
		this._globalState.update((state) => ({
			...state,
			contratacion: { ...state.contratacion, importeModalidadSeleccionada: undefined },
			metadata: { ...state.metadata, requiereRecotizacion: true }
		}));
	}

	clearAllPersistence(): void {
		sessionStorage.removeItem(this.STORAGE_KEY);
		this._globalState.set(INITIAL_INSURANCE_STATE);
	}

	/** Reemplaza el borrador sin invalidar la cotización recuperada. */
	restaurarProyecto(state: AutoInsuranceState): void {
		this._globalState.update((actual) => ({ ...state, configuracion: actual.configuracion }));
	}

	private loadFromStorage(): void {
		try {
			const saved = sessionStorage.getItem(this.STORAGE_KEY);
			if (!saved) return;
			const parsed = JSON.parse(saved) as AutoInsuranceState;
			this._globalState.set({ ...INITIAL_INSURANCE_STATE, ...parsed });
		} catch (e) {
			console.error('Error hydrating draft', e);
		}
	}

	private haCambiadoLaEntradaTarificable(anterior: AutoInsuranceState, actual: AutoInsuranceState): boolean {
		return JSON.stringify(this.entradaTarificable(anterior)) !== JSON.stringify(this.entradaTarificable(actual));
	}

	private entradaTarificable(estado: AutoInsuranceState): unknown {
		const { aceptaciones: _aceptaciones, ...contratacion } = estado.contratacion;
		delete contratacion.cotizacion;
		delete contratacion.proyectoGuardado;
		delete contratacion.fechaEfectoPoliza;
		delete contratacion.titularCuentaBancaria;
		delete contratacion.iban;
		delete contratacion.metodoPago;
		// La modalidad y las coberturas se seleccionan sobre una cotización ya obtenida.
		// No deben invalidar la parrilla al volver atrás: cada paso gestiona su propio recálculo.
		delete contratacion.modalidadSeleccionada;
		delete contratacion.importeModalidadSeleccionada;
		delete contratacion.coberturasOpcionalesSeleccionadas;
		delete contratacion.coberturasOpcionalesPorEscenario;

		return {
			configuracion: estado.configuracion,
			vehiculo: estado.vehiculo,
			historialRiesgo: estado.historialRiesgo,
			datosFormularioActivo: estado.datosFormularioActivo,
			roles: estado.roles,
			contratacion
		};
	}
}
