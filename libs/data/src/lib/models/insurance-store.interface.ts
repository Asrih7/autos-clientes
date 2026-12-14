import { Signal } from '@angular/core';
import { ProyectoRecuperadoDto } from '../dtos/proyecto-recuperado.dto';
import { ProvinciasPorCodigo } from '../dtos/provincia.dto';
import { RecoveryTarget } from '../mappers/gestion-proyecto-reverse/recovery-target.resolver';
import { EstadoProyecto } from './recuperacion-proyectos-view.model';

/** Which of the three application workflows the user is currently in. */
export type WorkflowType = 'COTIZACION' | 'SIMULACION' | 'RECUPERACION_PROYECTO';

/**
 * Global Orchestrator Contract used by Shell layout components & Route Guards
 * to enforce sequential wizard validation and linear waterfall state cleanup rules.
 */
export interface IGlobalInsuranceStore {
	/**
	 * Tracks whether the current wizard workflow context is operating as a
	 * full Quotation ('COTIZACION') or a preliminary Pre-Quotation ('SIMULACION').
	 */
	readonly operationalMode: Signal<'COTIZACION' | 'SIMULACION'>;

	/**
	 * Global workflow indicator: SIMULACION, RECUPERACION_PROYECTO (a saved project is being
	 * continued) or COTIZACION (regular quotation).
	 */
	readonly workflow: Signal<WorkflowType>;

	/** Id of the saved project being continued, or null when not in project recovery. */
	readonly recoveredProjectId: Signal<number | null>;

	/**
	 * Evaluates if the Customer (Cliente) step criteria is successfully met.
	 */
	readonly isClienteComplete: Signal<boolean>;

	/**
	 * Evaluates if both the Customer and Vehicle selection rules are completed.
	 * Enforces waterfall step validation rules.
	 */
	readonly isVehiculoComplete: Signal<boolean>;

	/**
	 * Evaluates if the wizard flow remains complete up to the Drivers (Conductores) phase.
	 */
	readonly isConductoresComplete: Signal<boolean>;

	/**
	 * Evaluates if the wizard flow remains complete up to the Premiums & Coverages (Primas y Coberturas) phase.
	 */
	readonly isPrimasCoberturasComplete: Signal<boolean>;

	/**
	 * Evaluates if the entire wizard application flow is finalized and ready for formal submission.
	 */
	readonly isFinalFlowComplete: Signal<boolean>;

	/**
	 * Changes the current execution mode variable state at the application orchestrator level.
	 *
	 * @param mode The newly assigned execution context profile target.
	 */
	setOperationalMode(mode: 'COTIZACION' | 'SIMULACION'): void;

	/**
	 * Takes a saved database project payload, executes the reverse mapping engine,
	 * and hydrates all underlying page-specific sub-feature stores simultaneously.
	 *
	 * @param restoredProject The raw data transfer object fetched from the HTTP layer.
	 */
	hydrateFromRestoredProject(
		restoredProject: ProyectoRecuperadoDto,
		estado: EstadoProyecto,
		provincias?: ProvinciasPorCodigo
	): RecoveryTarget;

	/**
	 * Wipes the wizard session data entirely from web session storage and resets all sub-feature stores
	 * back to their initial state configurations upon a finalized checkout purchase.
	 */
	clearSessionAfterPurchase(): void;
}
