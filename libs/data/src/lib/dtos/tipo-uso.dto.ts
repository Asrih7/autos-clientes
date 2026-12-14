export interface ApiTipoUsoRequest {
	combinacionComercial: string;
	codigoMediador: string;
	tipoVehiculo: string;
}

export interface ApiTipoUsoResponse {
	codigo: string;
	descripcion: string;
}
