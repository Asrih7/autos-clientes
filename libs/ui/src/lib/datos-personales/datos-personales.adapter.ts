import { esTipoDocumentoCliente, Person, toDocumentType, toTipoDocumentoCliente } from '@mnv-autos/shared';
import type { DatosPersonalesUiState } from './datos-personales.component';

/**
 * El componente de datos personales habla el vocabulario de la pantalla del cliente (`tipoDocumento`, `nacionalidad`);
 * la persona (`Person`) usa el del resto del flujo (`documento`, `pais`). Estas dos funciones son el único punto
 * de traducción.
 */
export function toDatosPersonalesUi(persona: Person): DatosPersonalesUiState {
	return {
		tipoDocumento: persona.documento ? toTipoDocumentoCliente(persona.documento) : null,
		numeroDocumento: persona.numeroDocumento,
		nacionalidad: persona.pais,
		nombre: persona.nombre,
		primerApellido: persona.primerApellido,
		segundoApellido: persona.segundoApellido,
		fechaNacimiento: persona.fechaNacimiento,
		razonSocial: persona.razonSocial
	};
}

/** Traduce solo los campos que vienen en el cambio. */
export function fromDatosPersonalesUi(cambios: Partial<DatosPersonalesUiState>): Partial<Person> {
	const persona: Partial<Person> = {};

	if ('nombre' in cambios) persona.nombre = cambios.nombre ?? null;
	if ('primerApellido' in cambios) persona.primerApellido = cambios.primerApellido ?? null;
	if ('segundoApellido' in cambios) persona.segundoApellido = cambios.segundoApellido ?? null;
	if ('razonSocial' in cambios) persona.razonSocial = cambios.razonSocial ?? null;
	if ('fechaNacimiento' in cambios) persona.fechaNacimiento = cambios.fechaNacimiento ?? null;
	if ('numeroDocumento' in cambios) persona.numeroDocumento = cambios.numeroDocumento ?? '';
	if ('nacionalidad' in cambios) persona.pais = cambios.nacionalidad ?? null;

	if (cambios.tipoDocumento !== undefined) {
		const tipo = cambios.tipoDocumento;
		persona.documento = esTipoDocumentoCliente(tipo) ? toDocumentType(tipo) : null;
	}

	return persona;
}
