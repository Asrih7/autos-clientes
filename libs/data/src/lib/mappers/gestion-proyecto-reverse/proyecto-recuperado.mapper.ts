import { ProyectoRecuperadoDto } from '../../dtos/proyecto-recuperado.dto';
import { ProvinciasPorCodigo } from '../../dtos/provincia.dto';
import { ClienteStateData } from '../../models/cliente-state.model';
import { PrimasStateData } from '../../models/primas-y-coberturas.model';

import { ConductoresStateData } from '../../store/conductores.store';
import { mapToClienteState } from './blocks/cliente-state.mapper';
import { mapToConductoresState } from './blocks/conductores-state.mapper';
import { mapToPrimasState } from './blocks/primas-state.mapper';
import { mapToVehiculoState } from './blocks/vehiculo-state.mapper';
import { VehiculoStateData } from '@mnv-autos/shared';

export interface MappedProyectoStates {
	cliente: ClienteStateData;
	vehiculo: VehiculoStateData;
	conductores: ConductoresStateData;
	coberturas: PrimasStateData;
}

export function mapProyectoResponseToStates(
	response: ProyectoRecuperadoDto,
	provincias?: ProvinciasPorCodigo
): MappedProyectoStates {
	const conductores = mapToConductoresState(response, provincias);
	return {
		cliente: mapToClienteState(response, provincias),
		vehiculo: mapToVehiculoState(response?.riesgoAutos?.vehiculo),
		conductores,
		coberturas: mapToPrimasState(response)
	};
}
