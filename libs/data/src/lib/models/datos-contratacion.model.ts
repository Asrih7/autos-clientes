import { esEmpresa } from '@mnv-autos/shared';
import type { Person } from '@mnv-autos/shared';

export type EstadoVerificacion = 'NO_REQUERIDA' | 'PENDIENTE' | 'VERIFICANDO' | 'COINCIDE' | 'NO_COINCIDE' | 'ERROR';

/** Campos comparados entre la matrícula consultada y el estado. TODO 'uso': /vehiculo/busqueda no lo devuelve. */
export type CampoVehiculoVerificado = 'marca' | 'modelo' | 'fechaPrimeraMatriculacion';
export type CampoSeguroVerificado = 'numeroSiniestros' | 'aniosCompania';

/**
 * Estado de una verificación (matrícula o póliza anterior). Los valores verificados no se guardan aquí:
 * viven en `VehiculoStateData.matricula` y `SeguroAnteriorState`. `valorVerificado` solo sirve para detectar
 * que un COINCIDE ya no corresponde a los datos actuales.
 */
export interface VerificacionState<TCampo extends string> {
	estado: EstadoVerificacion;
	diferencias: TCampo[];
	valorVerificado: string;
}

export type VerificacionVehiculoState = VerificacionState<CampoVehiculoVerificado>;
export type VerificacionSeguroState = VerificacionState<CampoSeguroVerificado>;

export interface BeneficiarioPersonaState {
	nombre: string;
	primerApellido: string;
	segundoApellido: string;
	dni: string;
	nacionalidad: string | null;
}

export interface BeneficiariosState {
	danios: BeneficiarioPersonaState;
	/** "El beneficiario de los daños y de la garantía es el mismo" */
	mismoBeneficiario: boolean;
	garantia: BeneficiarioPersonaState;
}

/**
 * Lo propio de "Datos de contratación". El resto de datos que se piden en esta pantalla (contacto del tomador,
 * nombre y dirección de propietario/conductores) forman parte de `ClienteStateData` y `Person`.
 */
export interface DatosContratacionStateData {
	inicializado: boolean;
	verificacionVehiculo: VerificacionVehiculoState;
	verificacionSeguro: VerificacionSeguroState;
	beneficiarios: BeneficiariosState;
}

/**
 * Datos del tomador que se piden en esta pantalla (el resto del tomador es del cliente y no se edita aquí).
 * Los guarda `TuClienteStore`, a través de `DatosContratacionStore.actualizarTomador`.
 */
export type CamposContratacionTomador = Pick<
	Person,
	| 'tratamiento'
	| 'nombre'
	| 'primerApellido'
	| 'segundoApellido'
	| 'razonSocial'
	| 'correoElectronico'
	| 'telefono'
	| 'idioma'
>;

/**
 * Datos de propietario y conductores distintos del tomador que se piden en esta pantalla (su identidad y su carnet
 * son de la pantalla de conductores). Los guarda `ConductoresStore`, a través de
 * `DatosContratacionStore.actualizarPersona`.
 */
export type CamposContratacionPersona = Pick<
	Person,
	'tratamiento' | 'nombre' | 'primerApellido' | 'segundoApellido' | 'telefono' | 'mismaDireccionTomador' | 'direccion'
>;

export const createEmptyBeneficiarioPersona = (): BeneficiarioPersonaState => ({
	nombre: '',
	primerApellido: '',
	segundoApellido: '',
	dni: '',
	nacionalidad: 'ES'
});

/** Beneficiario inicial: los mismos datos que el tomador (empresa: la razón social va en el nombre). */
export const createBeneficiarioDesdeTomador = (tomador: Person): BeneficiarioPersonaState => {
	const empresa = esEmpresa(tomador.documento);
	return {
		nombre: (empresa ? tomador.razonSocial : tomador.nombre) ?? '',
		primerApellido: empresa ? '' : (tomador.primerApellido ?? ''),
		segundoApellido: empresa ? '' : (tomador.segundoApellido ?? ''),
		dni: (tomador.numeroDocumento ?? '').toUpperCase(),
		nacionalidad: tomador.pais ?? 'ES'
	};
};

export const createInitialVerificacion = <TCampo extends string>(): VerificacionState<TCampo> => ({
	estado: 'PENDIENTE',
	diferencias: [],
	valorVerificado: ''
});

export const createInitialDatosContratacionState = (): DatosContratacionStateData => ({
	inicializado: false,
	verificacionVehiculo: createInitialVerificacion(),
	verificacionSeguro: createInitialVerificacion(),
	beneficiarios: {
		danios: createEmptyBeneficiarioPersona(),
		mismoBeneficiario: true,
		garantia: createEmptyBeneficiarioPersona()
	}
});
