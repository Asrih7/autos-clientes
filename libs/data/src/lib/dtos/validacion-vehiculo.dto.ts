export interface ValidacionMatriculaResult {
	readonly valida?: boolean;
	readonly tipoMatricula?: string;
	readonly matriculaNormalizada?: string;
}

export interface ValidacionMatriculaResponse extends ValidacionMatriculaResult {
	readonly body?: {
		readonly validaMatricula?: ValidacionMatriculaResult;
	};
}
