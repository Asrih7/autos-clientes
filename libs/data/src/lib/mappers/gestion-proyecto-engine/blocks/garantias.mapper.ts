import { EscenarioContratacion, GarantiasContratacion } from '../../../dtos/gestion-proyecto-request.dto';
import { AutoInsuranceState } from '../../../models/insurance-state.model';
import { getCampoNumero } from '../gestion-proyecto.mapper';

export function mapGarantiasBlock(data: AutoInsuranceState): GarantiasContratacion {
	return mapGarantiasBlockConOpciones(data);
}

/**
 * Construye las garantías que acepta el motor de emisión.
 *
 * La parrilla es una excepción: necesita calcular todos los precios y no debe
 * recibir escenarios. En el resto de llamadas solo se manda el escenario que
 * el usuario ha elegido y, dentro de él, las opcionales contratadas.
 */
export function mapGarantiasBlockConOpciones(
	data: AutoInsuranceState,
	{ incluirEscenarioSeleccionado = true }: { incluirEscenarioSeleccionado?: boolean } = {}
): GarantiasContratacion {
	const respuestaPrevia = data.contratacion.cotizacion;
	const seleccionadasPorEscenario = data.contratacion.coberturasOpcionalesPorEscenario ?? {};
	const codigoEscenarioSeleccionado = data.contratacion.modalidadSeleccionada?.codigo;

	const escenarioSeleccionado = incluirEscenarioSeleccionado && codigoEscenarioSeleccionado
		? respuestaPrevia?.escenarios.find((escenario) => escenario.codigo === codigoEscenarioSeleccionado)
		: undefined;

	const escenarios: EscenarioContratacion[] = escenarioSeleccionado
		? [mapEscenarioSeleccionado(escenarioSeleccionado, seleccionadasPorEscenario, data.contratacion.coberturasOpcionalesSeleccionadas)]
		: [];

	return {
		escenarioSeleccionado: incluirEscenarioSeleccionado ? codigoEscenarioSeleccionado ?? '' : '',
		datosGarantiaAutos: {
			capitalInvalidez: getCampoNumero(data, 'CAPITALI'),
			capitalFallecimiento: getCampoNumero(data, 'CAPITALF'),
			numeroPlazasAseguradas: getNumeroPlazasAseguradas(data)
		},
		escenarios
	};
}

function mapEscenarioSeleccionado(
	escenario: NonNullable<AutoInsuranceState['contratacion']['cotizacion']>['escenarios'][number],
	seleccionadasPorEscenario: Record<string, string[]>,
	seleccionadasGlobales: string[] | undefined
): EscenarioContratacion {
	// Si todavía no hay una interacción en P18, se respetan las opcionales
	// premarcadas recibidas de la primera tarificación.
	const haySeleccionPorEscenario = Object.keys(seleccionadasPorEscenario).length > 0;
	const seleccionadas = seleccionadasPorEscenario[escenario.codigo] ??
		(haySeleccionPorEscenario ? undefined : seleccionadasGlobales);
	const codigosContratados = new Set(
		seleccionadas ?? escenario.coberturasOpcionales.filter((cobertura) => cobertura.contratada).map((cobertura) => cobertura.codigo)
	);

	return {
		codigo: escenario.codigo,
		coberturasOpcionales: escenario.coberturasOpcionales
			.filter((cobertura) => codigosContratados.has(cobertura.codigo))
			.map((cobertura) => ({
				codigo: cobertura.codigo,
				contratada: true,
				codigoRelacionEscenario: cobertura.codigoRelacion,
				prima: 0
			}))
	};
}

function getNumeroPlazasAseguradas(data: AutoInsuranceState): number {
	// 1. Fetch cleanly from the nested details slice graph
	const plazasState = Number(data.vehiculo.detalles?.numeroPlazas);
	if (Number.isFinite(plazasState) && plazasState > 0) return plazasState;

	// 2. Query fallback lookup lists safely from the matching vehicle slice references
	const version = data.vehiculo.busqueda?.versiones?.find((item) => item.version.id === data.vehiculo.versionId);
	const plazasVersion = Number(version?.caracteristicas?.numeroPlazas);
	return Number.isFinite(plazasVersion) && plazasVersion > 0 ? plazasVersion : 0;
}
