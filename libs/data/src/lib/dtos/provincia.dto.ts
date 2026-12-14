export interface BuscarProvinciaRequest {
	usuario: string;
	aplicacion: string;
	descripcionProvincia: string;
}

export interface ProvinciaDto {
	tdescripcion: string;
	ccodigo: number;
	tdescripcionC: string;
}

/** Province names keyed by 2-digit code (e.g. '28' -> 'MADRID'). */
export type ProvinciasPorCodigo = ReadonlyMap<string, string>;

export function mapProvinciasToLookup(provincias: ProvinciaDto[] | null | undefined): ProvinciasPorCodigo {
	const lookup = new Map<string, string>();
	for (const provincia of provincias ?? []) {
		const nombre = provincia?.tdescripcion?.trim();
		if (nombre && provincia.ccodigo != null) {
			lookup.set(String(provincia.ccodigo).padStart(2, '0'), nombre);
		}
	}
	return lookup;
}
