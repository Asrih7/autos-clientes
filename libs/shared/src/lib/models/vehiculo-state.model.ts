import { Accesorio } from './accesorios.model';
import { CarroceriaOption } from './carroceria.model';
import { Marca } from './marca.model';
import { Modelo } from './modelo.model';
import { VersionVehiculo } from './version.model';

export interface VehiculoState {
	// Pure customer transactional data
	data: VehiculoStateData;

	// Search workflow operational flags
	isSearching: boolean;
	errorMsg: string | null;
}

export interface VehiculoStateData {
	matricula?: string | null;
	bastidor?: string | null;
	tipoFlujo?: TipoFlujoVehiculo;
	marcaSeleccionada?: Marca | null;
	modeloSeleccionado?: Modelo | null;
	versionSeleccionada?: VersionVehiculo | null;
	versionesDisponibles: VersionVehiculo[];
	carroceriaSeleccionada?: CarroceriaOption | null;
	fechaPrimeraMatriculacion?: string | null;
	tipoUso: string | null;
	usoOtrosSelected?: TipoSubUsoVehiculo | string | null;
	tieneRemolque?: boolean;
	tipoDeclaracionAccesorios?: 'SOLO_SERIE' | 'SI' | 'NO_DECLARAR';
	pestanaAccesoriosActiva?: 'GENERICOS' | 'FABRICANTE' | 'IMPORTE';
	accesoriosSeleccionados: Accesorio[];
	importeManualAccesorios?: number | null;
}

export type TipoFlujoVehiculo = 'MATRICULA' | 'MANUAL' | 'BASTIDOR';

export type TipoSubUsoVehiculo =
	| 'ALQUILER_SIN_CONDUCTOR'
	| 'ALQUILER_CON_CONDUCTOR'
	| 'AUTOESCUELA'
	| 'TAXI_VTC'
	| 'TRANSPORTE_MERCANCIAS'
	| 'VEHICULO_EMPRESA'
	| 'AMBULANCIA_URGENCIA';

export const createInitialVehiculoStateData = (precotizado = false): VehiculoStateData => ({
	accesoriosSeleccionados: [],
	tipoDeclaracionAccesorios: precotizado ? 'NO_DECLARAR' : 'SOLO_SERIE',
	fechaPrimeraMatriculacion: null,
	tieneRemolque: false,
	tipoUso: null,
	matricula: null,
	bastidor: null,
	tipoFlujo: 'MATRICULA',
	usoOtrosSelected: null,
	versionesDisponibles: []
});
export interface VehiculoUiState {
	isSearching: boolean;
	errorMsg: string | null;
	matriculaDraft: string | null;
	matriculaValidationError: string | null;
	accesoriosConfirmados: boolean;
	isVersionConfirmada: boolean;
	cacheMetodo: TipoFlujoVehiculo | null;
	cacheValorBusqueda: string | null;
}

export const createInitialVehiculoUiState = (): VehiculoUiState => ({
	isSearching: false,
	errorMsg: null,
	matriculaDraft: null,
	matriculaValidationError: null,
	accesoriosConfirmados: true,
	isVersionConfirmada: false,
	cacheMetodo: null,
	cacheValorBusqueda: null
});