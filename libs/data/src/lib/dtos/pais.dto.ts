export interface BuscarPaisRequest {
	usuario: string;
	aplicacion: string;
	descripcionPais: string;
}

export interface PaisDto {
	codigo: string;
	descripcion: string;
}
