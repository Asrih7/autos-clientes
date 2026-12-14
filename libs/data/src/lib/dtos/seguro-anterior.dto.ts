interface ApiCatalogoResponse {
	readonly codigo: string;
	readonly descripcion: string;
}

export type ApiAseguradorasResponse = ApiCatalogoResponse;

export type ApiAniosAseguradoResponse = ApiCatalogoResponse;

export type ApiNumeroSiniestrosResponse = ApiCatalogoResponse;
