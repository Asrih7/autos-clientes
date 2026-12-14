import {
	createEmptyDireccion,
	createEmptyPerson,
	createEmptyTelefono,
	NACIONALIDAD_POR_DEFECTO,
	Person,
	TIPO_DOCUMENTO_POR_DEFECTO,
	toDocumentType
} from '@mnv-autos/shared';

export type FlujoBusquedaCliente = 'INICIAL' | 'ENCONTRADO' | 'NO_ENCONTRADO_AVISO' | 'COMPLETAR_MANUAL';

/**
 * Estado de la pantalla del cliente: el flujo de búsqueda más el tomador, que es la misma `Person` que usan
 * propietario y conductores. El cliente y el tomador son la misma persona.
 */
export interface ClienteStateData {
	documentoBusqueda: string | null;
	flujoBusqueda: FlujoBusquedaCliente;
	tomador: Person;
}

/** Tomador sin informar: tipo de documento y nacionalidad por defecto, resto vacío. */
export const createInitialTomador = (): Person => ({
	...createEmptyPerson(''),
	documento: toDocumentType(TIPO_DOCUMENTO_POR_DEFECTO),
	pais: NACIONALIDAD_POR_DEFECTO,
	tratamiento: null,
	nombre: null,
	primerApellido: null,
	segundoApellido: null,
	razonSocial: null,
	direccion: createEmptyDireccion(),
	correoElectronico: '',
	telefono: createEmptyTelefono(),
	idioma: ''
});

export const createInitialClienteStateData = (): ClienteStateData => ({
	documentoBusqueda: null,
	flujoBusqueda: 'INICIAL',
	tomador: createInitialTomador()
});

export const FLUJO_BUSQUEDA = {
	INICIAL: 'INICIAL',
	ENCONTRADO: 'ENCONTRADO',
	NO_ENCONTRADO: 'NO_ENCONTRADO_AVISO',
	MANUAL: 'COMPLETAR_MANUAL'
} as const;
