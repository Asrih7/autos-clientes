import { ApiModeloResponse } from '../dtos/modelo.dto';
import { Modelo } from '@mnv-autos/shared';


export function mapToModelosDomain(apiMarcas: ApiModeloResponse[]): Modelo[] {
	return apiMarcas.map((api) => ({
		id: api.codigo,
		nombre: api.descripcion
	}));
}
