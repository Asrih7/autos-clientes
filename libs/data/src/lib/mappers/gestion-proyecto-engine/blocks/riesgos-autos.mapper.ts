import {
	createEmptyPerson,
	esEmpresa,
	Intervinientes,
	isoToEs,
	NACIONALIDAD_POR_DEFECTO,
	Person,
	VehiculoStateData
} from '@mnv-autos/shared';
import {
	AccesorioContratacion,
	ConductorContratacion,
	PropietarioContratacion,
	RiesgoAutosContratacion,
	SiniestralidadContratacion,
	VehiculoContratacion
} from '../../../dtos/gestion-proyecto-request.dto';
import { ClienteStateData } from '../../../models/cliente-state.model';

import { ConductoresStateData } from '../../../store/conductores.store';
import { combinarIntervinientes } from '../../intervinientes.mapper';
import { telefonoParaBackend } from '../../telefono.mapper';
import { TEMP_MOCKS } from '../gestion-proyecto.mapper';
import { mapClienteData, mapDireccion } from './tomador.mapper';

export function mapRiesgoAutosBlock(
	vehiculo: VehiculoStateData | null,
	cliente: ClienteStateData | null,
	conductores: ConductoresStateData | null
): RiesgoAutosContratacion {
	const intervinientes = conductores
		? combinarIntervinientes(cliente?.tomador ?? createEmptyPerson(''), conductores.intervinientes)
		: undefined;
	const isTomadorOwner = !!intervinientes?.tomadorEsPropietario;
	const propietarioData = isTomadorOwner ? intervinientes?.tomador : intervinientes?.propietario;

	return {
		vehiculo: mapVehiculosRiesgo(vehiculo, cliente),
		conductores: mapConductoresRiesgo(intervinientes, cliente),
		propietario: mapPersonToContratacion(propietarioData, cliente, isTomadorOwner),
		siniestralidad: mapSiniestralidad(conductores)
	};
}

function mapConductoresRiesgo(
	intervinientes: Intervinientes | undefined,
	cliente: ClienteStateData | null
): ConductorContratacion[] {
	const tomadorEsConductor = intervinientes?.tomadorEsConductorHabitual ?? false;

	const mappedDrivers: ConductorContratacion[] = [];

	if (intervinientes?.conductorHabitual) {
		mappedDrivers.push({
			...mapPersonToContratacion(intervinientes.conductorHabitual, cliente, tomadorEsConductor),
			tipoCarne: intervinientes.conductorHabitual?.tipoCarnet ?? '',
			conductorHabitual: true
		});
	}

	if (intervinientes?.conductoresOcasionales?.length) {
		intervinientes.conductoresOcasionales.forEach((occConductor) => {
			mappedDrivers.push({
				...mapPersonToContratacion(occConductor, cliente, false),
				tipoCarne: occConductor?.tipoCarnet ?? '',
				conductorHabitual: false
			});
		});
	}

	return mappedDrivers;
}

function mapPersonToContratacion(
	person: Person | undefined,
	cliente: ClienteStateData | null,
	esTomador: boolean
): PropietarioContratacion {
	const datosBase = mapClienteData(esTomador ? cliente?.tomador : null);
	// Propietario o conductor distinto del tomador: sus datos de contratación viven en la propia persona.
	const datosCliente =
		!esTomador && person?.numeroDocumento?.trim()
			? {
					...datosBase,
					nombre: person.nombre ?? '',
					apellido1: person.primerApellido ?? '',
					apellido2: person.segundoApellido ?? '',
					telefonoMovil: telefonoParaBackend(person.telefono),
					...mapDireccion((person.mismaDireccionTomador ?? true) ? cliente?.tomador.direccion : person.direccion)
				}
			: datosBase;
	const rawBirthDate = person?.fechaNacimiento || '';
	const rawLicenseDate = person?.fechaObtencionCarnet || '';
	const tipoIdentificador = String(person?.documento ?? '').toUpperCase();
	const isCompany = esEmpresa(tipoIdentificador);

	return {
		...datosCliente,
		tipoIdentificador,
		identificador: person?.numeroDocumento || '',
		pais: isCompany ? '' : person?.pais || NACIONALIDAD_POR_DEFECTO,
		razonSocial: isCompany ? datosCliente.nombre : '', // Added per Swagger
		fechaNacimiento: isoToEs(rawBirthDate),
		fechaCarne: isoToEs(rawLicenseDate)
	};
}

function mapVehiculosRiesgo(
	vehiculo: VehiculoStateData | null,
	cliente: ClienteStateData | null
): VehiculoContratacion {
	return {
		matricula: vehiculo?.matricula || '',
		isMatriculaPersonalizada: false,
		matriculaPersonalizada: '',
		bastidor: vehiculo?.bastidor || '',
		fechaMatriculacion: isoToEs(vehiculo?.fechaPrimeraMatriculacion),
		codigoBase7: vehiculo?.versionSeleccionada?.id || '',
		remolque: vehiculo?.tieneRemolque || false,
		codigoPostal: cliente?.tomador.direccion?.codigoPostal || '',
		codigoUso: TEMP_MOCKS.codigoUso, // PENDIENTE
		carrozado: vehiculo?.carroceriaSeleccionada?.codigo || '',
		accesorios: (vehiculo?.accesoriosSeleccionados || []).map(
			(acc, index): AccesorioContratacion => ({
				idAccesorio: acc.id?.toString() || index.toString(),
				descripcion: acc.descripcion || '',
				tipoAccesorio: acc.categoria || '',
				importe: acc?.precio,
				isMusical: false
			})
		)
	};
}

function mapSiniestralidad(conductores: ConductoresStateData | null): SiniestralidadContratacion {
	const seguro = conductores?.seguroAnterior;

	return {
		codigoCompania: seguro?.aseguradoraId ?? '',
		polizaCompania: seguro?.digitosPoliza ?? '',
		aniosCompaniaAnterior: seguro?.aniosAsegurado ?? '',
		numeroSiniestros: seguro?.siniestros ?? '',
		metodoSinco: 'MANUAL' // PENDIENTE LOS VALORES
	};
}
