import { DocumentType, esTipoDocumentoCliente, parseDocumentType, parseToIso, toDocumentType } from '@mnv-autos/shared';
import { ProyectoRecuperadoDto } from '../../../dtos/proyecto-recuperado.dto';
import { ProvinciasPorCodigo } from '../../../dtos/provincia.dto';
import { ClienteStateData, createInitialTomador } from '../../../models/cliente-state.model';
import { mapTelefono } from '../../telefono.mapper';

/**
 * Rebuilds the text Google Autocomplete would have written, same shape as
 * GoogleAutocompleteService.formatAddress: "<tipo vía> <calle> <número>, <CP> <localidad>".
 */
function construirBusquedaGoogle(direccion: {
	tipoVia: string;
	nombreVia: string;
	numero: string;
	codigoPostal: string;
	localidad: string;
}): string {
	const calle = [direccion.tipoVia, direccion.nombreVia, direccion.numero].filter(Boolean).join(' ').trim();
	const sufijo = [direccion.codigoPostal, direccion.localidad].filter(Boolean).join(' ');
	return [calle, sufijo].filter(Boolean).join(', ');
}

/**
 * `complemento` is saved as "<tipo vía> <calle> <número>, <CP> <localidad>[, <otros>]".
 * The number is whatever follows "<tipo vía> <calle>" in the first segment; blank if it cannot be found.
 */
function extraerNumero(complemento: string | undefined, tipoVia: string, nombreVia: string): string {
	const primerSegmento = complemento?.split(',')[0]?.trim() ?? '';
	const calle = [tipoVia, nombreVia].filter(Boolean).join(' ').trim();
	if (!primerSegmento || !calle || !primerSegmento.toLowerCase().startsWith(calle.toLowerCase())) return '';

	const numero = primerSegmento.slice(calle.length).trim();
	return /^\d+\S*$/.test(numero) ? numero : '';
}

/**
 * Everything in `complemento` after the "<CP> <localidad>" segment (e.g. "piso 2, puerta 3").
 * Blank when the text does not follow the saved format, so unrelated content is never shown as "otros".
 */
function extraerOtros(complemento: string | undefined, codigoPostal: string): string {
	const segmentos = (complemento ?? '').split(',').map((segmento) => segmento.trim());
	if (!codigoPostal || !segmentos[1]?.startsWith(codigoPostal)) return '';
	return segmentos.slice(2).filter(Boolean).join(', ');
}

/** El backend envía el tipo en el vocabulario del cliente (`PASAPORTE`); la persona usa el del validador (`passport`). */
function mapDocumento(tipoIdentificador: string | undefined): DocumentType | null {
	if (esTipoDocumentoCliente(tipoIdentificador)) return toDocumentType(tipoIdentificador);
	return parseDocumentType(tipoIdentificador) ?? null;
}

export function mapToClienteState(
	response: ProyectoRecuperadoDto,
	provincias: ProvinciasPorCodigo = new Map()
): ClienteStateData {
	const tomador = response?.tomador;
	const isCif = tomador?.tipoIdentificador === 'CIF';
	const postalCode = tomador?.codigoPostal || '';
	const codigoProvincia = tomador?.codigoProvincia || postalCode.slice(0, 2);

	const tipoVia = tomador?.codigoTipoVia || '';
	const nombreVia = tomador?.nombreCalle || '';
	const numero = extraerNumero(tomador?.complemento, tipoVia, nombreVia);
	const localidad = tomador?.localidad || '';

	// Si el conductor habitual es el propio tomador, su carnet es el del tomador.
	const conductorHabitual = response?.riesgoAutos?.conductores?.find(
		(conductor) =>
			conductor.conductorHabitual && !!tomador?.identificador && conductor.identificador === tomador.identificador
	);

	return {
		documentoBusqueda: tomador?.identificador || null,
		flujoBusqueda: 'ENCONTRADO',
		tomador: {
			...createInitialTomador(),
			documento: mapDocumento(tomador?.tipoIdentificador),
			numeroDocumento: tomador?.identificador || '',
			nombre: !isCif ? tomador?.nombre || null : null,
			primerApellido: tomador?.apellido1 || null,
			segundoApellido: tomador?.apellido2 || null,
			razonSocial: isCif ? tomador?.nombre || null : null,
			fechaNacimiento: tomador?.fechNaci ? (parseToIso(tomador.fechNaci) ?? null) : null,
			pais: tomador?.pais || 'ES',
			direccion: {
				tipoVia,
				nombreVia,
				busquedaGoogle: construirBusquedaGoogle({ tipoVia, nombreVia, numero, codigoPostal: postalCode, localidad }),
				codigoPostal: postalCode,
				localidad,
				provincia: provincias.get(codigoProvincia) ?? '',
				numero,
				otros: extraerOtros(tomador?.complemento, postalCode)
			},
			// El tratamiento no se recupera: el DTO no define un campo para él.
			tratamiento: null,
			correoElectronico: tomador?.email ?? '',
			telefono: mapTelefono(tomador?.telefonoMovil),
			idioma: response?.otrosDatos?.idioma ?? '',
			tipoCarnet: conductorHabitual?.tipoCarne || null,
			fechaObtencionCarnet: conductorHabitual?.fechaCarne ? (parseToIso(conductorHabitual.fechaCarne) ?? null) : null
		}
	};
}
