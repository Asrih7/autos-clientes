export interface FormaPagoOpcionDto {
	codigo: string;
	descripcion: string;
}

export interface FormaPagoDto {
	tipo: 'primerRecibo' | 'sucesivos';
	opciones: FormaPagoOpcionDto[];
}
