import { NegociacionContratacion } from '../../../dtos/gestion-proyecto-request.dto';
import { AutoInsuranceState } from '../../../models/insurance-state.model';
import { getCampoPorDefecto, TEMP_MOCKS } from '../gestion-proyecto.mapper';

export function mapNegociacionBlock(data: AutoInsuranceState): NegociacionContratacion {
	return {
		combinacionComercial: data.configuracion.combinacionesComerciales?.[0]?.codigo ?? TEMP_MOCKS.combinacionComercial,
		periodicidadPago:
			data.contratacion.periodicidadPago ??
			data.contratacion.cotizacion?.datosCotizacion.codigoPeriodicidad ??
			getCampoPorDefecto(data, 'PERCOBRO') ??
			TEMP_MOCKS.periodicidadPago,
		recargoFraccionamiento: '',
		descuento: '',
		recargo: '',
		autorizadorDescuento: ''
	};
}
