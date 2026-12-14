// Base interface containing ONLY the elements shared by all 3 endpoints
export interface GestionProyectoRequestDto {
	identificadorEmision: string;
	mediador: MediadorContratacion;
	tomador: TomadorContratacion;
	contrato: ContratoContratacion;
	negociacion: NegociacionContratacion;
	otrosDatos: OtrosDatosContratacion;
	riesgoAutos: RiesgoAutosContratacion;
	garantias: GarantiasContratacion;
	funcionalidadesEmpleado?: FuncionalidadesEmpleado; // Added as optional
}

// 1. Contratar: Extends base and strictly adds the mandatory 'pago'
export interface ContratarRequestDto extends GestionProyectoRequestDto {
	pago: PagoContratacion;
}

// 2. Derogaciones: Extends base and strictly adds the mandatory 'derogacion'
export interface DerogacionRequestDto extends GestionProyectoRequestDto {
	derogacion: DerogacionContratacion;
}

// 3. Guardar Proyecto: Structural identity with the base elements
export type GuardarProyectoRequestDto = GestionProyectoRequestDto;

export interface MediadorContratacion {
	codigo: string;
}

export interface ContratoContratacion {
	productoTecnico: string;
	cicloRenovacion: string;
	efectoPoliza: string;
	vencimientoPoliza: string;
	fechaTarifa: string;
}

export interface NegociacionContratacion {
	combinacionComercial: string;
	periodicidadPago: string;
	recargoFraccionamiento: string;
	descuento: string;
	recargo: string;
	autorizadorDescuento: string;
}

export interface FuncionalidadesEmpleado {
	numeroExpedienteSGO: string;
	forzarSAS: boolean;
	forzarSINCO: boolean;
	nivelSiniestralidadRC: number;
	nivelSiniestralidadDanios: number;
}

export interface OtrosDatosContratacion {
	idioma: string;
	firmaElectronica: boolean;
	preCotizado: boolean;
	nombrePresupuesto?: string;
}

export interface RiesgoAutosContratacion {
	vehiculo: VehiculoContratacion;
	conductores: ConductorContratacion[];
	propietario: PropietarioContratacion;
	siniestralidad: SiniestralidadContratacion;
}

export interface VehiculoContratacion {
	matricula: string;
	isMatriculaPersonalizada: boolean;
	matriculaPersonalizada: string;
	bastidor: string;
	fechaMatriculacion: string;
	codigoBase7: string;
	codigoPostal: string;
	codigoUso: string;
	accesorios: AccesorioContratacion[];
	remolque: boolean;
	carrozado: string;
}

export interface AccesorioContratacion {
	idAccesorio: string;
	descripcion: string;
	tipoAccesorio: string;
	importe: number;
	isMusical: boolean;
}

export interface PersonaContratacion {
	tipoIdentificador: string;
	identificador: string;
	nombre: string;
	apellido1: string;
	apellido2: string;
	sexo: string;
	codigoTipoVia: string;
	codigoPostal: string;
	localidad: string;
	codigoProvincia: string;
	pais: string;
	telefonoMovil?: string;
	email?: string;
	nombreCalle: string;
	complemento: string;
}

export interface TomadorContratacion extends PersonaContratacion {
	fechNaci: string;
}

export interface ConductorContratacion extends PersonaContratacion {
	tipoCarne: string;
	fechaNacimiento: string;
	fechaCarne: string;
	tipoRelacion?: string;
	conductorHabitual: boolean;
}

export interface PropietarioContratacion extends PersonaContratacion {
	razonSocial?: string;
	fechaNacimiento: string;
	fechaCarne: string;
}

export interface SiniestralidadContratacion {
	metodoSinco: string;
	codigoCompania: string;
	polizaCompania: string;
	aniosCompaniaAnterior: string;
	numeroSiniestros: string;
}

export interface GarantiasContratacion {
	escenarioSeleccionado: string;
	datosGarantiaAutos: DatosGarantiaAutos;
	escenarios: EscenarioContratacion[];
}

export interface DatosGarantiaAutos {
	capitalInvalidez: number;
	capitalFallecimiento: number;
	numeroPlazasAseguradas: number;
}

export interface EscenarioContratacion {
	codigo: string;
	coberturasOpcionales: CoberturaOpcionalContratacion[];
}

export interface CoberturaOpcionalContratacion {
	codigo: string;
	contratada: boolean;
	codigoRelacionEscenario: string;
}

export interface DerogacionContratacion {
	argumentacionComercial: string;
}

export interface PagoContratacion {
	codigoMedioPago: string;
	numeroCuenta: string;
}
