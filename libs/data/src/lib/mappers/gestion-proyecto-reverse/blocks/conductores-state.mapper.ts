import {
	createEmptyDireccion,
	createEmptyPerson,
	Direccion,
	DocumentType,
	parseToIso,
	Person
} from '@mnv-autos/shared';
import { PersonaContratacion } from '../../../dtos/gestion-proyecto-request.dto';
import { ProyectoRecuperadoDto } from '../../../dtos/proyecto-recuperado.dto';
import { ProvinciasPorCodigo } from '../../../dtos/provincia.dto';
import { ConductoresStateData } from '../../../store/conductores.store';
import { mapTelefono } from '../../telefono.mapper';

function mismaDireccion(a: PersonaContratacion | undefined, b: PersonaContratacion | undefined): boolean {
	if (!a || !b) return true;
	return (
		a.codigoPostal === b.codigoPostal &&
		a.nombreCalle === b.nombreCalle &&
		a.codigoTipoVia === b.codigoTipoVia &&
		a.complemento === b.complemento
	);
}

function mapDireccion(persona: PersonaContratacion, provincias: ProvinciasPorCodigo): Direccion {
	return {
		...createEmptyDireccion(),
		nombreVia: persona.nombreCalle || '',
		codigoPostal: persona.codigoPostal || '',
		localidad: persona.localidad || '',
		provincia: provincias.get(persona.codigoProvincia || persona.codigoPostal?.slice(0, 2) || '') ?? '',
		otros: persona.complemento || ''
	};
}

/**
 * Datos que "Datos de contratación" pide para propietario y conductores (nombre, teléfono, dirección).
 * El tratamiento no se recupera: el DTO no define un campo para él.
 */
function mapDatosContacto(
	dto: PersonaContratacion | undefined,
	tomadorDto: PersonaContratacion | undefined,
	provincias: ProvinciasPorCodigo
): Partial<Person> {
	if (!dto) return {};
	const misma = mismaDireccion(dto, tomadorDto);
	return {
		nombre: dto.nombre ?? '',
		primerApellido: dto.apellido1 ?? '',
		segundoApellido: dto.apellido2 ?? '',
		telefono: mapTelefono(dto.telefonoMovil),
		mismaDireccionTomador: misma,
		direccion: misma ? createEmptyDireccion() : mapDireccion(dto, provincias)
	};
}

export function mapToConductoresState(
	response: ProyectoRecuperadoDto,
	provincias: ProvinciasPorCodigo = new Map()
): ConductoresStateData {
	const riesgo = response?.riesgoAutos;
	const contrato = response?.contrato;
	const siniestros = riesgo?.siniestralidad;

	const mainDriverDto = riesgo?.conductores?.find((c) => c.conductorHabitual === true);
	const occasionalDriversDto = riesgo?.conductores?.filter((c) => !c.conductorHabitual) || [];

	// El conductor habitual es el tomador solo si es la misma persona.
	const tomadorEsConductorHabitual = !!mainDriverDto && mainDriverDto.identificador === response.tomador.identificador;
	const tomadorEsPropietario = riesgo?.propietario?.identificador === response.tomador.identificador;

	return {
		alta: {
			fechaInicio: contrato?.efectoPoliza ? (parseToIso(contrato.efectoPoliza) ?? '') : '',
			confirmacion: true
		},
		intervinientes: {
			tomadorEsPropietario,
			tomadorEsConductorHabitual,
			conductorHabitual: mainDriverDto
				? {
						id: '',
						documento: mainDriverDto.tipoIdentificador as DocumentType,
						numeroDocumento: mainDriverDto.identificador || '',
						fechaNacimiento: mainDriverDto.fechaNacimiento ? parseToIso(mainDriverDto.fechaNacimiento) : '',
						fechaObtencionCarnet: mainDriverDto.fechaCarne ? parseToIso(mainDriverDto.fechaCarne) : '',
						tipoCarnet: mainDriverDto.tipoCarne || null,
						pais: mainDriverDto.pais || 'ES',
						mismaDireccionTomador: false, // Flag PENDIENTE de SISNET
						...(tomadorEsConductorHabitual ? {} : mapDatosContacto(mainDriverDto, response.tomador, provincias))
					}
				: createEmptyPerson(''),
			propietario: riesgo?.propietario
				? {
						id: '',
						documento: riesgo.propietario.tipoIdentificador as DocumentType,
						numeroDocumento: riesgo.propietario.identificador || '',
						fechaNacimiento: riesgo.propietario.fechaNacimiento ? parseToIso(riesgo.propietario.fechaNacimiento) : '',
						fechaObtencionCarnet: '',
						tipoCarnet: null,
						pais: riesgo.propietario.pais || 'ES',
						mismaDireccionTomador: false, // Flag PENDIENTE de SISNET
						...(tomadorEsPropietario ? {} : mapDatosContacto(riesgo.propietario, response.tomador, provincias))
					}
				: createEmptyPerson(''),
			conductoresOcasionales: occasionalDriversDto.map(
				(occ): Person => ({
					id: '',
					documento: occ.tipoIdentificador as DocumentType,
					numeroDocumento: occ.identificador || '',
					fechaNacimiento: occ.fechaNacimiento ? parseToIso(occ.fechaNacimiento) : '',
					fechaObtencionCarnet: occ.fechaCarne ? parseToIso(occ.fechaCarne) : '',
					tipoCarnet: occ.tipoCarne || null,
					pais: occ.pais || 'ES',
					mismaDireccionTomador: false, // Flag PENDIENTE de SISNET
					...mapDatosContacto(occ, response.tomador, provincias)
				})
			)
		},
		seguroAnterior: {
			seguroAnterior: !!(siniestros?.codigoCompania || siniestros?.polizaCompania),
			aseguradoraId: siniestros?.codigoCompania || '',
			digitosPoliza: siniestros?.polizaCompania || '',
			aniosAsegurado: siniestros?.aniosCompaniaAnterior || '',
			siniestros: siniestros?.numeroSiniestros || ''
		}
	};
}
