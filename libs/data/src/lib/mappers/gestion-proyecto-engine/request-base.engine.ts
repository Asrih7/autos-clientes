import { GestionProyectoRequestDto } from '../../dtos/gestion-proyecto-request.dto';
import { ClienteStateData } from '../../models/cliente-state.model';
import { DatosConfiguracionTransversal } from '../../models/configuracion.model';
import { Escenario } from '../../models/cotizacion.model';
import { PrimasStateData } from '../../models/primas-y-coberturas.model';

import { ConductoresStateData } from '../../store/conductores.store';
import { mapContratoBlock } from './blocks/contrato.mapper';
import { mapFuncionalidadesEmpleadoBlock } from './blocks/funcionalidades-empleado.mapper';
import { mapGarantiasBlock } from './blocks/garantias.mapper';
import { mapMediadorBlock } from './blocks/mediador.mapper';
import { mapNegociacionBlock } from './blocks/negociacion.mapper';
import { mapOtrosDatosBlock } from './blocks/otros-datos.mapper';
import { mapRiesgoAutosBlock } from './blocks/riesgos-autos.mapper';
import { mapTomadorBlock } from './blocks/tomador.mapper';
import { VehiculoStateData } from '@mnv-autos/shared';

export function mapToGestionProyectoRequestBase(
	cliente: ClienteStateData | null,
	vehiculo: VehiculoStateData | null,
	conductores: ConductoresStateData | null,
	coberturas: PrimasStateData | null,
	transversal: DatosConfiguracionTransversal | null,
	idiomaOverride?: string,
	listadoEscenarios?: Escenario[],
	precotizado = false
): GestionProyectoRequestDto {
	return {
		identificadorEmision: transversal?.identificadorEmision ?? '',
		mediador: mapMediadorBlock(),
		tomador: mapTomadorBlock(cliente),
		contrato: mapContratoBlock(conductores, transversal),
		negociacion: mapNegociacionBlock(coberturas, transversal),
		otrosDatos: mapOtrosDatosBlock(idiomaOverride || cliente?.tomador.idioma, precotizado),
		riesgoAutos: mapRiesgoAutosBlock(vehiculo, cliente, conductores),
		garantias: mapGarantiasBlock(coberturas, listadoEscenarios),
		// PENDIENTE: beneficiarios (DatosContratacionStore) y tratamiento (cliente/personas) no tienen campo en GestionProyectoRequestDto
		funcionalidadesEmpleado: mapFuncionalidadesEmpleadoBlock()
	};
}
