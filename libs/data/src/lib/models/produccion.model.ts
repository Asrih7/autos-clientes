import type { CountryCode } from 'libphonenumber-js';

export interface ComunicacionesState {
	correoElectronico: string;
	telefono: string;
	telefonoPais: CountryCode | null;
	idioma: string;
	enviarDocumentacionEmail: boolean;
	aceptaCesionDatos: boolean;
	recibirComunicacionesEmail: boolean;
}

export interface ProduccionBaseStateData {
	comunicaciones: ComunicacionesState;
}

export interface GuardarProyectoStateData extends ProduccionBaseStateData {
	nombreProyecto: string;
}

export interface SolicitarDerogacionStateData extends ProduccionBaseStateData {
	notasDerogacion: string;
}

export function createEmptyComunicaciones(): ComunicacionesState {
	return {
		correoElectronico: '',
		telefono: '',
		telefonoPais: null,
		idioma: '',
		enviarDocumentacionEmail: false,
		aceptaCesionDatos: false,
		recibirComunicacionesEmail: false
	};
}

export function createEmptyGuardarProyectoState(): GuardarProyectoStateData {
	return {
		comunicaciones: createEmptyComunicaciones(),
		nombreProyecto: ''
	};
}

export function createEmptySolicitarDerogacionState(): SolicitarDerogacionStateData {
	return {
		comunicaciones: createEmptyComunicaciones(),
		notasDerogacion: ''
	};
}
