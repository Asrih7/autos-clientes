import { ApiMarcaResponse } from '../dtos/marca.dto';
import { Marca } from '@mnv-autos/shared';


export function mapAndSortMarcasDomain(apiMarcas: ApiMarcaResponse[]): Marca[] {
	if (!apiMarcas || apiMarcas.length === 0) return [];

	const seenIds = new Set<string>();
	const uniqueMappedBrands: Marca[] = [];

	// Single-pass strategy for Mapping + Deduplication
	for (const api of apiMarcas) {
		const id = api.codigo;

		if (!seenIds.has(id)) {
			seenIds.add(id);

			uniqueMappedBrands.push({
				id: id,
				nombre: api.descripcion,
				orden: api.orden ?? 0,
				logoUrl: resolveSafeLogoPath(api.descripcion)
			});
		}
	}

	return uniqueMappedBrands.sort((a, b) => a.nombre.localeCompare(b.nombre));
}

const AVAILABLE_BRAND_LOGOS = [
	{ codigo: '11', descripcion: 'AUDI' },
	{ codigo: '16', descripcion: 'BMW' },
	{ codigo: '20', descripcion: 'CITROEN' },
	{ codigo: '113', descripcion: 'DAF' },
	{ codigo: '25', descripcion: 'FIAT' },
	{ codigo: '26', descripcion: 'FORD' },
	{ codigo: '29', descripcion: 'HONDA' },
	{ codigo: '30', descripcion: 'HYUNDAI' },
	{ codigo: '306', descripcion: 'IVECO' },
	{ codigo: '262', descripcion: 'JOHN DEERE' },
	{ codigo: '205', descripcion: 'KAWASAKI' },
	{ codigo: '75', descripcion: 'KIA' },
	{ codigo: '206', descripcion: 'KTM' },
	{ codigo: '308', descripcion: 'MAN' },
	{ codigo: '44', descripcion: 'MERCEDES' },
	{ codigo: '268', descripcion: 'NEW HOLLAND' },
	{ codigo: '47', descripcion: 'NISSAN' },
	{ codigo: '48', descripcion: 'OPEL' },
	{ codigo: '49', descripcion: 'PEUGEOT' },
	{ codigo: '226', descripcion: 'PIAGGIO' },
	{ codigo: '52', descripcion: 'RENAULT' },
	{ codigo: '57', descripcion: 'SEAT' },
	{ codigo: '1739', descripcion: 'SEGWAY' },
	{ codigo: '59', descripcion: 'SKODA' },
	{ codigo: '62', descripcion: 'SUZUKI' },
	{ codigo: '64', descripcion: 'TOYOTA' },
	{ codigo: '67', descripcion: 'VOLKSWAGEN' },
	{ codigo: '68', descripcion: 'VOLVO' },
	{ codigo: '242', descripcion: 'YAMAHA' }
] as const; // Using 'as const' gives better compiler optimization bounds

const LOGO_DESCRIPTIONS_ON_DISK = new Set<string>(AVAILABLE_BRAND_LOGOS.map((item) => item.descripcion));

function resolveSafeLogoPath(descripcion: string): string {
	if (LOGO_DESCRIPTIONS_ON_DISK.has(descripcion)) {
		return `/assets/images/marcas/${descripcion}.png`;
	}
	return '/assets/images/marcas/NOEXISTE.png';
}
