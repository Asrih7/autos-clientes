import { addOneYear, isoToEs } from '@mnv-autos/shared';
import { ContratoContratacion } from '../../../dtos/gestion-proyecto-request.dto';
import { DatosConfiguracionTransversal, ProductoTecnicoDto, CAMPOS_KEYS } from '../../../models/configuracion.model';
import { ConductoresStateData } from '../../../store/conductores.store';
import { findDefaultValue, TEMP_MOCKS } from '../gestion-proyecto.mapper';

export function mapContratoBlock(
	conductores: ConductoresStateData | null,
	transversal: DatosConfiguracionTransversal | null
): ContratoContratacion {
	const activeProduct: ProductoTecnicoDto | undefined = transversal?.productos?.productoTecnico?.[0];
	const fechaInicioPoliza: string = conductores?.alta?.fechaInicio ?? '';

	return {
		productoTecnico: activeProduct?.codigo ?? TEMP_MOCKS.productoTecnico,
		cicloRenovacion: findDefaultValue(transversal, CAMPOS_KEYS.CICLOREN) ?? TEMP_MOCKS.cicloRenovacion,
		efectoPoliza: isoToEs(fechaInicioPoliza),
		vencimientoPoliza: isoToEs(addOneYear(fechaInicioPoliza)),
		fechaTarifa: '' //PENDIENTE
	};
}
