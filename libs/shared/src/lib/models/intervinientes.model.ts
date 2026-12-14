import { DocumentType } from '../utils/document-number-validator';
import { Direccion } from './direccion.model';
import { Telefono } from './telefono.model';

export type ValidationStatus = 'valid' | 'required' | 'invalid';

export type PersonRole = 'tomador' | 'propietario' | 'conductor';

/**
 * Persona interviniente en el seguro (tomador, propietario o conductor). Es a la vez el modelo de formulario
 * y el estado persistido: las fechas son ISO `yyyy-MM-dd`.
 */
export interface Person {
	id: string;
	documento: DocumentType | null;
	numeroDocumento: string;
	pais: string | null;
	fechaNacimiento?: string | null;
	tipoCarnet?: string | null;
	fechaObtencionCarnet?: string | null;

	// Datos personales y de contacto. Los informa el cliente (tomador) en su pantalla, y propietario y conductores
	// en "Datos de contratación"; por eso son opcionales.
	tratamiento?: string | null;
	nombre?: string | null;
	primerApellido?: string | null;
	segundoApellido?: string | null;
	telefono?: Telefono;
	direccion?: Direccion;
	/** Propietario y conductores: su dirección es la del tomador. */
	mismaDireccionTomador: boolean;

	// Solo tomador
	razonSocial?: string | null;
	correoElectronico?: string;
	/** Idioma de la documentación. */
	idioma?: string;
}

export interface Intervinientes {
	tomadorEsPropietario: boolean;
	tomadorEsConductorHabitual: boolean;
	tomador: Person;
	propietario: Person;
	conductorHabitual: Person;
	conductoresOcasionales: Person[];
}

/**
 * Lo que guarda el paso de conductores: todo menos el tomador, que es el cliente y vive en su propio estado.
 * Cuando el tomador es propietario o conductor habitual, esa persona no se guarda: se toma del tomador.
 */
export type IntervinientesState = Omit<Intervinientes, 'tomador'>;

export const PERSON_ROLES = {
	TOMADOR: 'tomador',
	PROPIETARIO: 'propietario',
	CONDUCTOR: 'conductor'
} as const;

export function createEmptyPerson(id: string = crypto.randomUUID()): Person {
	return {
		id,
		documento: null,
		numeroDocumento: '',
		pais: null,
		fechaNacimiento: null,
		tipoCarnet: null,
		fechaObtencionCarnet: null,
		mismaDireccionTomador: true
	};
}

export function createInitialIntervinientesState(): IntervinientesState {
	return {
		tomadorEsPropietario: true,
		tomadorEsConductorHabitual: true,
		propietario: createEmptyPerson(''),
		conductorHabitual: createEmptyPerson(''),
		conductoresOcasionales: []
	};
}
