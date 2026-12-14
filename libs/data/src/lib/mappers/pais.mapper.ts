import type { DropdownOption } from '@mnv-autos/shared';
import type { PaisDto } from '../dtos/pais.dto';

export function mapPaisesToOptions(paises: readonly PaisDto[]): DropdownOption[] {
	return paises.map(({ codigo, descripcion }) => ({ value: codigo, label: descripcion }));
}
