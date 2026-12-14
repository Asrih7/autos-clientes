import { EstadoProyecto } from '../../models/recuperacion-proyectos-view.model';
import { ViewSelectedType } from '../../models/primas-y-coberturas.model';

export type RecoveryOperationalMode = 'COTIZACION' | 'SIMULACION';

export interface RecoveryTarget {
	readonly route: string;
	readonly mode: RecoveryOperationalMode;
	readonly viewSelected: ViewSelectedType | null;
}

/**
 * Where a recovered project should land, from its saved state. Whether the hydrated data is
 * enough to reach that step is left to the wizard guard, which redirects to the first missing step.
 */
export function resolveRecoveryTarget(estado: EstadoProyecto): RecoveryTarget {
	switch (estado) {
		case 'incompleto':
		case 'guardado':
		case 'derogacion_solicitada':
		case 'derogacion_aceptada':
		case 'derogacion_rechazada':
			return { route: '/primas-y-coberturas', mode: 'COTIZACION', viewSelected: null };
		case 'completo':
			return { route: '/produccion/datos-contratacion', mode: 'COTIZACION', viewSelected: 'RESUMEN' };
		case 'simulacion':
		default:
			return { route: '/tu-cliente', mode: 'COTIZACION', viewSelected: null };
	}
}
