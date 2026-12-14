export interface DomainDireccionCliente {
	busquedaGoogle: string;
	codigoPostal: string;
	provincia: string;
	localidad: string;
	tipoVia: string;
	nombreVia: string;
	numero: string;
	otros?: string;
}

export interface DomainClienteData {
	id: string;
	numeroDocumento: string;
	nombre: string;
	primerApellido: string;
	segundoApellido: string;
	razonSocial?: string;
	fechaNacimiento: string;
	direccion: DomainDireccionCliente;
}
