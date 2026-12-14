export interface GuardarProyectoApiResponse {
	body: {
		datosCotizacion: GuardarProyectoResponse;
	};
}

export interface GuardarProyectoResponse {
	identificadorCotizacion: number;
	versionCotizacion: number;
	numeroCotizacion: number;
}

export type SolicitarDerogacionResponse = GuardarProyectoResponse;

export interface GuardarProyectoErrorResponse {
	header?: {
		error?: {
			message?: string;
		};
	};
}