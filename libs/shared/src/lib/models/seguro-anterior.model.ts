export interface SeguroAnteriorState {
	seguroAnterior: boolean | null;
	aseguradoraId: string;
	aniosAsegurado: string;
	siniestros: string;
	digitosPoliza: string;
}

export function createInitialSeguroAnteriorState(): SeguroAnteriorState {
	return {
		seguroAnterior: null,
		aseguradoraId: '',
		aniosAsegurado: '',
		siniestros: '',
		digitosPoliza: ''
	};
}
