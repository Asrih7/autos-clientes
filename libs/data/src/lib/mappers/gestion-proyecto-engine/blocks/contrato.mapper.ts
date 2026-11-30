
import { formatDate } from '@mnv-autos-clientes/shared';
import { getCampoPorDefecto, TEMP_MOCKS } from '../gestion-proyecto.mapper';
import { ContratoContratacion } from '../../../dtos/gestion-proyecto-request.dto';
import { AutoInsuranceState } from '../../../models/insurance-state.model';

export function mapContratoBlock(data: AutoInsuranceState): ContratoContratacion {
	const hoy = new Date();
	const efectoPoliza = data.contratacion.fechaEfectoPoliza || formatDate(hoy);
	const vencimiento = new Date(efectoPoliza);
	if (Number.isNaN(vencimiento.getTime())) vencimiento.setTime(hoy.getTime());
	vencimiento.setFullYear(vencimiento.getFullYear() + 1);

	return {
		productoTecnico: data.configuracion.productoTecnicoConfigurado?.codigo ?? TEMP_MOCKS.productoTecnico,
		cicloRenovacion: getCampoPorDefecto(data, 'CICLOREN') ?? TEMP_MOCKS.cicloRenovacion,
		efectoPoliza,
		vencimientoPoliza: formatDate(vencimiento),
		fechaTarifa: formatDate(hoy)
	};
}
