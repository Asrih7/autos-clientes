import {
	BeneficiarioResumen,
	DireccionResumen,
	IntervinienteResumen,
	ResumenViewData
} from '../models/resumen-view.model';
import { ClienteStateData } from '../models/cliente-state.model';

import { ConductoresStateData } from '../store/conductores.store';
import { PrimasStateData } from '../models/primas-y-coberturas.model';
import type { Direccion, DropdownOption, Person } from '@mnv-autos/shared';
import { createEmptyPerson, IDIOMAS_DOCUMENTACION, TRATAMIENTOS, VehiculoStateData } from '@mnv-autos/shared';
import { BeneficiarioPersonaState, DatosContratacionStateData } from '../models/datos-contratacion.model';
import { combinarIntervinientes } from './intervinientes.mapper';

/**
 * Transforms ISO strings or standard date descriptors safely into 'dd/mm/yyyy' format.
 */
function parseAndFormatDate(dateInput: string | null | undefined): string {
	if (!dateInput) return '---';

	const normalized = dateInput.replace(/\s+/g, '-');
	const parts = normalized.split(/[-/]/);

	if (parts.length === 3 && parts[0].length === 4) {
		const [year, month, day] = parts;
		return `${day}/${month}/${year}`;
	}

	return dateInput;
}

/**
 * Maps composite full names out of broken token collections safely.
 */
function formatFullName(nombre?: string | null, ap1?: string | null, ap2?: string | null): string {
	return `${nombre ?? ''} ${ap1 ?? ''} ${ap2 ?? ''}`.trim() || '---';
}

/**
 * Resolves a country code to its label, falling back to the raw code.
 */
function resolvePais(codigo: string | null | undefined, paises: readonly DropdownOption[]): string {
	return paises.find((pais) => pais.value === codigo)?.label || codigo || '---';
}

/** Datos de una persona tal como se muestran en el bloque de intervinientes. */
function mapInterviniente(persona: Person | undefined): IntervinienteResumen {
	return {
		nombre: formatFullName(persona?.nombre, persona?.primerApellido, persona?.segundoApellido),
		documento: persona?.numeroDocumento || '---',
		fechaNacimiento: parseAndFormatDate(persona?.fechaNacimiento),
		tipoCarnet: persona?.tipoCarnet || '---',
		edadObtencion: parseAndFormatDate(persona?.fechaObtencionCarnet),
		tratamiento: TRATAMIENTOS.find((t) => t.value === persona?.tratamiento)?.label ?? '---',
		telefono: persona?.telefono?.internationalNumber || '---',
		mismaDireccionTomador: persona?.mismaDireccionTomador,
		direccion: mapDireccionResumen(persona?.direccion)
	};
}

/** Dirección formateada igual que en la sección del cliente. */
function mapDireccionResumen(direccion: Direccion | undefined): DireccionResumen {
	return {
		direccion: [direccion?.busquedaGoogle, direccion?.otros?.trim()].filter(Boolean).join(', ') || '---',
		codigoPostal: direccion?.codigoPostal || '---',
		localidad: direccion?.localidad || '---',
		provincia: direccion?.provincia || '---'
	};
}

function mapBeneficiario(persona: BeneficiarioPersonaState, paises: readonly DropdownOption[]): BeneficiarioResumen {
	return {
		nombre: formatFullName(persona.nombre, persona.primerApellido, persona.segundoApellido),
		documento: persona.dni?.trim() || '---',
		nacionalidad: resolvePais(persona.nacionalidad, paises)
	};
}

/**
 * Compiles a scannable textual overview description match for a vehicle asset.
 */
function mapVehiculoResumen(vehiculo: VehiculoStateData | null): string {
	if (!vehiculo) return '---';
	const marca = vehiculo.marcaSeleccionada?.nombre ?? '';
	const modelo = vehiculo.modeloSeleccionado?.nombre ?? '';
	const version = vehiculo.versionSeleccionada?.nombre ?? '';
	return `${marca} ${modelo} ${version}`.trim() || '---';
}

/**
 * Maps localized comma-separated strings of supplementary elements assigned to a vehicle.
 */
function mapAccesoriosDeclarados(vehiculo: VehiculoStateData | null): string {
	if (!vehiculo?.accesoriosSeleccionados?.length) {
		return 'Sin accesorios adicionales';
	}
	return (
		vehiculo.accesoriosSeleccionados
			.map((a) => a.descripcion)
			.filter(Boolean)
			.join(', ') || 'Sin accesorios adicionales'
	);
}

export function mapToResumenViewData(
	cliente: ClienteStateData | null,
	vehiculo: VehiculoStateData | null,
	conductores: ConductoresStateData | null,
	coberturas: PrimasStateData | null,
	paises: readonly DropdownOption[] = [],
	datosContratacion: DatosContratacionStateData | null = null
): ResumenViewData {
	const tomador = cliente?.tomador;
	const intervinientesInfo = conductores
		? combinarIntervinientes(tomador ?? createEmptyPerson(''), conductores.intervinientes)
		: undefined;
	const propietario = intervinientesInfo?.propietario;
	const habitual = intervinientesInfo?.conductorHabitual;

	const nombreTomador = formatFullName(tomador?.nombre, tomador?.primerApellido, tomador?.segundoApellido);

	const fechaInicioPoliza = conductores?.alta?.fechaInicio || '';
	const fechaVencimientoCalculada = fechaInicioPoliza
		? (() => {
				const dateObj = new Date(fechaInicioPoliza);
				if (!isNaN(dateObj.getTime())) {
					dateObj.setFullYear(dateObj.getFullYear() + 1);
					return dateObj.toISOString().split('T')[0]; // Returns YYYY-MM-DD
				}
				return '';
			})()
		: '';

	const nacionalidadDescripcion = resolvePais(tomador?.pais, paises);

	const beneficiariosState = datosContratacion?.beneficiarios;
	const beneficiarioDanios = beneficiariosState ? mapBeneficiario(beneficiariosState.danios, paises) : undefined;

	const idioma = IDIOMAS_DOCUMENTACION.find((i) => i.value === tomador?.idioma)?.label ?? tomador?.idioma;

	return {
		beneficiarios:
			beneficiariosState && beneficiarioDanios
				? {
						danios: beneficiarioDanios,
						mismoBeneficiario: beneficiariosState.mismoBeneficiario,
						garantia: beneficiariosState.mismoBeneficiario
							? beneficiarioDanios
							: mapBeneficiario(beneficiariosState.garantia, paises)
					}
				: undefined,
		tomadorNombre: nombreTomador,
		vehiculoResumen: mapVehiculoResumen(vehiculo),
		modalidad: coberturas?.datosModalidad?.descripcion || '---',
		primaTotal: coberturas?.datosModalidad?.primaTotal
			? `${coberturas.datosModalidad.primaTotal.toFixed(2)} € / año`
			: '---',
		inicioCobertura: parseAndFormatDate(fechaInicioPoliza),
		finCobertura: parseAndFormatDate(fechaVencimientoCalculada),

		cliente: {
			nombre: nombreTomador,
			documento: tomador?.numeroDocumento || '---',
			fechaNacimiento: parseAndFormatDate(tomador?.fechaNacimiento),
			nacionalidad: nacionalidadDescripcion,
			direccion:
				[tomador?.direccion?.busquedaGoogle, tomador?.direccion?.otros?.trim()].filter(Boolean).join(', ') || '---',
			codigoPostal: tomador?.direccion?.codigoPostal || '---',
			localidad: tomador?.direccion?.localidad || '---'
		},
		vehiculo: {
			version: vehiculo?.versionSeleccionada?.nombre || '---',
			fechaMatriculation: parseAndFormatDate(vehiculo?.fechaPrimeraMatriculacion),
			remolque: vehiculo?.tieneRemolque ? 'Sí' : 'No',
			carroceria: vehiculo?.carroceriaSeleccionada?.descripcion || '---',
			uso: vehiculo?.tipoUso || '---',
			accesoriosDeclarados: mapAccesoriosDeclarados(vehiculo)
		},
		intervinientes: {
			tomador: {
				...mapInterviniente(tomador),
				email: tomador?.correoElectronico || '---',
				idioma: idioma || '---'
			},
			tomadorEsPropietario: intervinientesInfo?.tomadorEsPropietario ?? false,
			tomadorEsConductorHabitual: intervinientesInfo?.tomadorEsConductorHabitual ?? false,
			// Propietario y conductor habitual solo se muestran cuando son otra persona.
			propietario:
				intervinientesInfo && !intervinientesInfo.tomadorEsPropietario ? mapInterviniente(propietario) : undefined,
			conductorHabitual:
				intervinientesInfo && !intervinientesInfo.tomadorEsConductorHabitual ? mapInterviniente(habitual) : undefined,
			conductoresOcasionales: intervinientesInfo?.conductoresOcasionales.map((cond) => mapInterviniente(cond)) || []
		},
		coberturas: {
			modalidad: coberturas?.datosModalidad?.descripcion || '---',
			fraccionamiento: coberturas?.fraccionamiento || { value: 'ANUA', label: 'Anual' },
			incluidas: (coberturas?.datosModalidad?.coberturasObligatorias || []).map((c) => c.descripcion),
			opcionales: (coberturas?.coberturasOpcionales || []).map((c) => ({
				label: c.descripcion,
				precio: 'Incluido' // pendiente desde SISNET
			}))
		}
	};
}
