import { NegociacionContratacion } from '../../../dtos/gestion-proyecto-request.dto';
import {
	CAMPOS_KEYS,
	CombinacionComercialDto,
	DatosConfiguracionTransversal,
	ProductoTecnicoDto,
} from '../../../models/configuracion.model';
import { PrimasStateData } from '../../../models/primas-y-coberturas.model';
import { findDefaultValue, TEMP_MOCKS } from '../gestion-proyecto.mapper';

export function mapNegociacionBlock(
	coberturas: PrimasStateData | null,
	transversal: DatosConfiguracionTransversal | null
): NegociacionContratacion {
	const activeProduct: ProductoTecnicoDto | undefined = transversal?.productos?.productoTecnico?.[0];
	const activeCombo: CombinacionComercialDto | undefined = activeProduct?.combinacionComercial?.[0];
	const defaultPeriod = findDefaultValue(transversal, CAMPOS_KEYS.PERCOBRO);

	return {
		combinacionComercial: activeCombo?.codigo || TEMP_MOCKS.combinacionComercial,
		periodicidadPago: coberturas?.fraccionamiento?.value || defaultPeriod || TEMP_MOCKS.periodicidadPago,
		recargoFraccionamiento: '',
		descuento: '',
		recargo: '',
		autorizadorDescuento: ''
	};
}
