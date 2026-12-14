export interface BuscarDatosClienteRequest {
	documento: string;
	codCiaDgs: string;
	nombre: string;
	apellido1: string;
	apellido2: string;
	razonSocial: string | null;
	telefono: string;
	email: string;
	mediador: string;
	puntoVenta: string;
	csb: string;
	oficina: string;
	usuario: string;
	aplicacion: string;
	consultarProspect: string;
	idioma: string;
}

export interface DomicilioDto {
	tipoVia?: string;
	via?: string;
	num?: string;
	codPostal?: string;
	provincia?: string;
	poblacion?: string;
	restoDom?: string;
	codPais?: string;
}

export interface ClienteDto {
	clienId: number;
	documento: string;
	tipoPersona: string;
	nombre: string;
	apell1: string;
	apell2: string;
	razonSocial?: string;
	fecNac: string; // Format e.g., 'YYYY-MM-DD' or 'DD/MM/YYYY'
	indSexo?: string;
	domicilio?: DomicilioDto;
}

export interface ProspectoClienteDto {
	intervId: number;
	documento: string;
	tipoPersona: string;
	nombre: string;
	apell1: string;
	apell2: string;
	razonSocial?: string;
	fecNac: string;
	indSexo?: string;
}

export interface BuscarDatosClienteResponse {
	clientes: ClienteDto[];
	prospectoClientes: ProspectoClienteDto[];
}
