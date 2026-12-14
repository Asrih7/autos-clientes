import { ProyectoRecuperadoDto } from '../../../dtos/proyecto-recuperado.dto';
import { PrimasStateData } from '../../../models/primas-y-coberturas.model';

export function mapToPrimasState(response: ProyectoRecuperadoDto): PrimasStateData {
	const salidaPrecio = response?.salidaPrecio;
	const datosCotizacion = salidaPrecio?.datosCotizacion;
	const selectedEscenarioCodigo = datosCotizacion?.escenarioSeleccionado || '';

	const activeScenario = salidaPrecio?.escenarios?.find((e) => e.codigo === selectedEscenarioCodigo);

	const mappedObligatorias = (activeScenario?.coberturasObligatorias || []).map((cob) => ({
		codigo: cob.codigo,
		descripcion: cob.descripcion || ''
	}));

	const mappedOpcionales = (activeScenario?.coberturasOpcionales || [])
		.filter((cob) => cob.contratada)
		.map((cob) => ({
			codigo: cob.codigo,
			descripcion: cob.descripcion || ''
		}));

	const rawPeriodicidad = response.negociacion?.periodicidadPago || 'ANUA';
	const fraccionamientoLabel = rawPeriodicidad === 'ANUA' ? 'Anual' : 'Fraccionado';

	return {
		escenarioSeleccionado: selectedEscenarioCodigo,
		viewSelected: null,

		datosModalidad: {
			descripcion: activeScenario?.descripcion || '',
			primaTotal: activeScenario?.primaTotal || 0,
			derogacion: activeScenario?.derogacion ?? false,
			coberturasObligatorias: mappedObligatorias
		},

		coberturasOpcionales: mappedOpcionales,

		datosGarantiaAutos: { //PENDIENTE DE SISNET
			capitalInvalidez: '0',
			capitalFallecimiento: '0',
			numeroPlazasAseguradas: '0'
		},

		fraccionamiento: {
			value: rawPeriodicidad,
			label: fraccionamientoLabel
		}
	};
}
