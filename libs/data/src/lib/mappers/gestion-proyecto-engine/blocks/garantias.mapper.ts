import { GarantiasContratacion, EscenarioContratacion } from '../../../dtos/gestion-proyecto-request.dto';
import { Escenario } from '../../../models/cotizacion.model';
import { PrimasStateData } from '../../../models/primas-y-coberturas.model';

export function mapGarantiasBlock(
	coberturas: PrimasStateData | null,
	listadoEscenarios?: Escenario[]
): GarantiasContratacion {
	const escenarioSeleccionado = coberturas?.escenarioSeleccionado || "";
	const coberturasSeleccionadas = coberturas?.coberturasOpcionales || [];

	const escenarioConCoberturas = {
		codigo: escenarioSeleccionado,
		coberturasOpcionales: coberturasSeleccionadas.map(cobertura => ({
			codigo: cobertura.codigo,
			contratada: true,
			codigoRelacionEscenario: escenarioSeleccionado
		}))
	}

	const garantiaEscenarios: EscenarioContratacion[] = listadoEscenarios ? listadoEscenarios.map(escenario => ({
		codigo: escenario.codigo,
		coberturasOpcionales: escenario.coberturasOpcionales
			.filter(cobertura => cobertura.contratada)
			.map(cobertura => ({
				codigo: cobertura.codigo,
				contratada: cobertura.contratada,
				codigoRelacionEscenario: cobertura.codigoRelacion
			}))
	})) : [];

	const escenarios = garantiaEscenarios.length === 0 ? [escenarioConCoberturas]
		: garantiaEscenarios
			.map(escenario => (escenario.codigo === escenarioSeleccionado) ? escenarioConCoberturas : escenario)
			.filter(escenario => escenario.coberturasOpcionales.length > 0);

	return {
		escenarioSeleccionado,
		datosGarantiaAutos: {
			capitalInvalidez: Number(coberturas?.datosGarantiaAutos?.capitalInvalidez),
			capitalFallecimiento: Number(coberturas?.datosGarantiaAutos?.capitalFallecimiento),
			numeroPlazasAseguradas: Number(coberturas?.datosGarantiaAutos?.numeroPlazasAseguradas)
		},
		escenarios
	};
}
