import { ApiCarroceriaResponse } from '../dtos/carroceria.dto';
import { CarroceriaOption } from '@mnv-autos/shared';


export function mapToCarroceriasDomain(dtoList: ApiCarroceriaResponse[]): CarroceriaOption[] {
	if (!dtoList) return [];
	return dtoList.map((dto) => ({
		codigo: dto.codigo,
		descripcion: dto.descripcion
	}));
}
