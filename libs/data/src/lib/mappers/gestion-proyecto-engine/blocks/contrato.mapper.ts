
import { formatDate } from '@mnv-autos-clientes/shared';
import { getCampoPorDefecto, TEMP_MOCKS } from '../gestion-proyecto.mapper';
import { ContratoContratacion } from '../../../dtos/gestion-proyecto-request.dto';
import { AutoInsuranceState } from '../../../models/insurance-state.model';
import { getFechaPersonaParaApi } from '../helpers/persona.helper';

export function mapContratoBlock(data: AutoInsuranceState): ContratoContratacion {
	const hoy = new Date();
	// El control de fecha conserva el valor en ISO, pero el endpoint de emisión
	// espera el mismo formato dd/MM/yyyy que el resto de fechas del contrato.
	const efectoPoliza = getFechaPersonaParaApi(data.contratacion.fechaEfectoPoliza, formatDate(hoy));
	const vencimiento = fechaDesdeApi(efectoPoliza) ?? new Date(hoy);
	vencimiento.setFullYear(vencimiento.getFullYear() + 1);

	return {
		productoTecnico: data.configuracion.productoTecnicoConfigurado?.codigo ?? TEMP_MOCKS.productoTecnico,
		cicloRenovacion: getCampoPorDefecto(data, 'CICLOREN') ?? TEMP_MOCKS.cicloRenovacion,
		efectoPoliza,
		vencimientoPoliza: formatDate(vencimiento),
		fechaTarifa: formatDate(hoy)
	};
}

function fechaDesdeApi(valor: string): Date | undefined {
	const coincidencia = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(valor);
	if (!coincidencia) return undefined;

	const [, dia, mes, anio] = coincidencia;
	const fecha = new Date(Number(anio), Number(mes) - 1, Number(dia));
	return fecha.getFullYear() === Number(anio) && fecha.getMonth() === Number(mes) - 1 && fecha.getDate() === Number(dia)
		? fecha
		: undefined;
}
