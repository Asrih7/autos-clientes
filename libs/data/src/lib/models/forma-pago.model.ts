export interface FormaPagoOpcion {
	codigo: string;
	descripcion: string;
}

export interface FormasPago {
	primerRecibo: FormaPagoOpcion[];
	sucesivos: FormaPagoOpcion[];
}
