export interface VersionVehiculo {
	id: string;
	nombre: string;
	combustible: string;
	cilindradaCc: string;
	potenciaCv: string;
	numeroPuertas: string;
	numeroPlazas: string;
	anioLanzamiento: string;
	tipoVehiculo: string;
	codigoActividad: string;
}

export interface FilterDropdownOption {
	value: string;
	label: string;
}

export type TipoFiltroVersion =
	| 'anio'
	| 'numeroPuertas'
	| 'cilindradaCc'
	| 'potenciaCv'
	| 'combustible'
	| 'versionTipo';
