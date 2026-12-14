import type { CountryCode } from 'libphonenumber-js';
import {
	esEmpresa,
	parseToIso,
	Person,
	SeguroAnteriorState,
	Telefono,
	validateSearchDocument,
	VehiculoStateData
} from '@mnv-autos/shared';
import { ApiVehiculoResponse } from '../dtos/busqueda-vehiculo.dto';
import {
	BeneficiarioPersonaState,
	BeneficiariosState,
	CampoSeguroVerificado,
	CampoVehiculoVerificado
} from '../models/datos-contratacion.model';
import { PolizaAnterior } from '../models/poliza-anterior.model';
import { isOptionalEmailValid, isOptionalPhoneValid } from './comunicaciones.validator';

export const DIGITOS_POLIZA_PATTERN = /^\d{5}$/;

const filled = (value: string | null | undefined): boolean => !!value && value.trim().length > 0;

const telefonoValido = (telefono: Telefono): boolean =>
	isOptionalPhoneValid(telefono.nationalNumber, (telefono.countryIso as CountryCode | null) ?? null);

/** Teléfono obligatorio: debe estar informado y ser válido. */
const telefonoRequeridoValido = (telefono: Telefono | undefined): boolean =>
	!!telefono && filled(telefono.nationalNumber) && telefonoValido(telefono);

/**
 * Compara marca, modelo y fecha de primera matriculación del estado con la consulta por matrícula.
 * TODO: añadir 'uso' cuando se confirme su correspondencia con codigoActividad.
 */
export function compararVehiculo(vehiculo: VehiculoStateData, api: ApiVehiculoResponse): CampoVehiculoVerificado[] {
	const diferencias: CampoVehiculoVerificado[] = [];
	const versiones = api?.versiones ?? [];

	const marcaId = vehiculo.marcaSeleccionada?.id;
	if (!marcaId || !versiones.some((v) => v.marca?.id === marcaId)) diferencias.push('marca');

	const modeloId = vehiculo.modeloSeleccionado?.id;
	if (!modeloId || !versiones.some((v) => v.modelo?.id === modeloId)) diferencias.push('modelo');

	const fechaApi = parseToIso(api?.fechaPrimeraMatriculacion)?.slice(0, 10);
	const fechaState = vehiculo.fechaPrimeraMatriculacion?.slice(0, 10);
	if (!fechaApi || !fechaState || fechaApi !== fechaState) diferencias.push('fechaPrimeraMatriculacion');

	return diferencias;
}

/**
 * Compara los datos declarados con la póliza consultada. Un valor declarado vacío no se compara:
 * en conductores no se piden años ni siniestros cuando se informan los 5 dígitos de la póliza.
 */
export function compararSeguro(seguro: SeguroAnteriorState, poliza: PolizaAnterior): CampoSeguroVerificado[] {
	const diferencias: CampoSeguroVerificado[] = [];
	if (filled(seguro.siniestros) && seguro.siniestros !== poliza.numeroSiniestros) diferencias.push('numeroSiniestros');
	if (filled(seguro.aniosAsegurado) && seguro.aniosAsegurado !== poliza.aniosCompania) {
		diferencias.push('aniosCompania');
	}
	return diferencias;
}

/** Datos de contacto del tomador. Las personas jurídicas (CIF) no tienen tratamiento. */
export function validateTomadorContratacion(tomador: Person): boolean {
	const { correoElectronico = '', telefono } = tomador;
	return (
		(esEmpresa(tomador.documento) || filled(tomador.tratamiento)) &&
		filled(correoElectronico) &&
		isOptionalEmailValid(correoElectronico) &&
		telefonoRequeridoValido(telefono) &&
		filled(tomador.idioma)
	);
}

/**
 * Datos de contratación de propietario o conductor. El teléfono es obligatorio;
 * el resto de campos opcionales sin informar cuentan como vacíos.
 */
export function validateIntervinienteContratacion(persona: Person): boolean {
	const basicos = filled(persona.tratamiento) && filled(persona.nombre) && filled(persona.primerApellido);
	const direccion = persona.direccion;
	const direccionOk =
		(persona.mismaDireccionTomador ?? true) ||
		(filled(direccion?.nombreVia) &&
			filled(direccion?.codigoPostal) &&
			filled(direccion?.provincia) &&
			filled(direccion?.localidad));
	return basicos && telefonoRequeridoValido(persona.telefono) && direccionOk;
}

export const beneficiarioVacio = (b: BeneficiarioPersonaState): boolean =>
	!filled(b.nombre) && !filled(b.primerApellido) && !filled(b.segundoApellido) && !filled(b.dni);

function validateBeneficiarioPersona(b: BeneficiarioPersonaState): boolean {
	if (beneficiarioVacio(b)) return true;
	return filled(b.nombre) && filled(b.primerApellido) && filled(b.nacionalidad) && !!validateSearchDocument(b.dni);
}

export function validateBeneficiarios(beneficiarios: BeneficiariosState): boolean {
	return (
		validateBeneficiarioPersona(beneficiarios.danios) &&
		(beneficiarios.mismoBeneficiario || validateBeneficiarioPersona(beneficiarios.garantia))
	);
}
