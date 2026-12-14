import { ApiPolizaAnteriorResponse } from '../dtos/poliza-anterior.dto';
import { PolizaAnterior } from '../models/poliza-anterior.model';

export function mapToPolizaAnteriorDomain(dto: ApiPolizaAnteriorResponse): PolizaAnterior {
	return {
		aniosCompania: String(dto?.aniosCompania ?? ''),
		numeroSiniestros: String(dto?.numeroSiniestros ?? '')
	};
}
