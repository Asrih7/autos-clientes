import { DropdownOption } from '@mnv-autos/shared';
import {
	ApiAniosAseguradoResponse,
	ApiAseguradorasResponse,
	ApiNumeroSiniestrosResponse
} from '../dtos/seguro-anterior.dto';

export function mapToAseguradorasDomain(apiAseguradoras: ApiAseguradorasResponse[]): DropdownOption[] {
	return apiAseguradoras.map((api) => ({
		label: api.descripcion,
		value: api.codigo
	}));
}

export function mapToAniosAseguradoDomain(apiAniosAsegurado: ApiAniosAseguradoResponse[]): DropdownOption[] {
	return apiAniosAsegurado.map((api) => ({
		label: api.descripcion,
		value: api.codigo
	}));
}

export function mapToNumeroSiniestrosDomain(apiNumeroSiniestros: ApiNumeroSiniestrosResponse[]): DropdownOption[] {
	return apiNumeroSiniestros.map((api) => ({
		label: api.descripcion,
		value: api.codigo
	}));
}
