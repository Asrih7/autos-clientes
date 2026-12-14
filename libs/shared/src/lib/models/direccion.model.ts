export interface Direccion {
	busquedaGoogle: string;
	codigoPostal: string;
	provincia: string;
	localidad: string;
	tipoVia: string;
	nombreVia: string;
	numero: string;
	otros?: string;
}

export const createEmptyDireccion = (): Direccion => ({
	busquedaGoogle: '',
	codigoPostal: '',
	provincia: '',
	localidad: '',
	tipoVia: '',
	nombreVia: '',
	numero: '',
	otros: ''
});
