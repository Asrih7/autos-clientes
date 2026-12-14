import {
	MediadorContratacion,
	TomadorContratacion,
	ContratoContratacion,
	NegociacionContratacion,
	FuncionalidadesEmpleado,
	ConductorContratacion,
	SiniestralidadContratacion,
	PersonaContratacion
} from './gestion-proyecto-request.dto';

export interface ProyectoRecuperadoDto {
	identificadorEmision: number;
	mediador: MediadorContratacion;
	tomador: TomadorRecuperadoDto;
	contrato: ContratoRecuperadoDto;
	negociacion: NegociacionContratacion;
	otrosDatos: OtrosDatosRecuperadosDto;
	riesgoAutos: RiesgoAutosRecuperadosDto;
	salidaPrecio: SalidaPrecioRecuperadoDto;
	funcionalidadesEmpleado?: FuncionalidadesEmpleado;
	pago: PagoRecuperadoDto;
}

export interface TomadorRecuperadoDto extends TomadorContratacion {
	codigo?: string;
}

export type ContratoRecuperadoDto = ContratoContratacion;

export interface OtrosDatosRecuperadosDto {
	cesionComision: string;
	gastosAdministracion: string;
	gastosAdquisicion: string;
	idioma: string;
	medioPago: string;
	comisionesPersonalizadas: number;
	subagente: string;
	fechCuadCom: string;
	fechCuadComSuba: string;
	factoTec: number;
	primaInv: number;
	motivoSupl: string;
	firmaElectronica: boolean;
	recargoRenovacion: number;
	pupvfrmelc: boolean;
	dtoCodCol: string;
	dtoCol: number;
	dtoCom: number;
	dialogoCia: string;
	swclcole: string;
	preCotizado: boolean;
	derogacion: boolean;
	nombrePresupuesto: string;
}

export interface RiesgoAutosRecuperadosDto {
	vehiculo: VehiculoRecuperadoDto;
	conductores: ConductorContratacion[];
	propietario: PropietarioRecuperadoDto;
	siniestralidad: SiniestralidadContratacion;
}

export interface VehiculoRecuperadoDto {
	matricula: string;
	isMatriculaPersonalizada: boolean;
	matriculaPersonalizada: string;
	bastidor: string;
	fechaMatriculacion: string;
	codigoBase7: string;
	remolque: boolean;
	codigoUso: string;
	carrozado: string;
	accesorios: AccesorioRecuperadoDto[];
}

export interface AccesorioRecuperadoDto {
	idAccesorio: string;
	descripcion: string;
	tipoAccesorio: string;
	importe: number;
	isMusical: boolean;
}

export interface PropietarioRecuperadoDto extends PersonaContratacion {
	fechaNacimiento: string;
}

export interface SalidaPrecioRecuperadoDto {
	datosCotizacion: DatosCotizacionRecuperadoDto;
	escenarios: EscenarioPrecioRecuperadoDto[];
}

export interface DatosCotizacionRecuperadoDto {
	identificadorCotizacion: number;
	versionCotizacion: number;
	numeroCotizacion: number;
	codigoCombinacion: string;
	codigoPeriodicidad: string;
	escenarioSeleccionado: string;
}

export interface EscenarioPrecioRecuperadoDto {
	codigo: string;
	descripcion: string;
	orden: string;
	derogacion: boolean;
	primaTotal: number;
	primerRecibo: number;
	restoRecibos: number;
	franquicia: number;
	agrupacion: {
		codigo: string;
		descripcion: string;
		orden: number;
		codigoRelacion: string;
	};
	coberturasObligatorias: CoberturaObligatoriaDto[];
	coberturasOpcionales: CoberturaOpcionalDto[];
}

export interface CoberturaObligatoriaDto {
	codigo: string;
	descripcion: string;
	codigoRelacion: string;
}

export interface CoberturaOpcionalDto {
	codigo: string;
	descripcion: string;
	contratada: boolean;
	codigoRelacion: string;
	prima: number;
}

export interface PagoRecuperadoDto {
	codigoMedioPago: string;
	swCobMed: string;
	numeroCuenta: string;
}
