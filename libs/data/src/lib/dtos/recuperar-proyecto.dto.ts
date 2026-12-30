/** Contrato de GET /autos/emision/cotizar?idCotizacion=... */
export interface ProyectoRecuperadoDto {
	identificadorEmision: number;
	mediador?: { codigo?: string };
	tomador?: ProyectoRecuperadoTomadorDto;
	contrato?: {
		productoTecnico?: string;
		cicloRenovacion?: string;
		efectoPoliza?: string;
		vencimientoPoliza?: string;
		fechaTarifa?: string;
	};
	negociacion?: {
		combinacionComercial?: string;
		periodicidadPago?: string;
		recargoFraccionamiento?: string;
		descuento?: string;
		recargo?: string;
		autorizadorDescuento?: string;
	};
	otrosDatos?: {
		idioma?: string;
		firmaElectronica?: boolean;
		preCotizado?: boolean;
		cesionComision?: string;
		gastosAdministracion?: string;
		gastosAdquisicion?: string;
		medioPago?: string;
		comisionesPersonalizadas?: number;
		subagente?: string;
		derogacion?: boolean;
		nombrePresupuesto?: string;
		FECHCUADCOM?: string;
		FECHCUADCOMSUBA?: string;
		FACTOTEC?: number;
		PRIMAINV?: number;
		MOTIVOSUPL?: string;
		RECARGO_RENOVACION?: number;
		PUPVFRMELC?: boolean;
		DTOCODCOL?: string;
		DTOCOL?: number;
		DTOCOM?: number;
		DIALOGO_CIA?: string;
		SWCLCOLE?: string;
	};
	riesgoAutos?: {
		conductores?: ProyectoRecuperadoConductorDto[];
		propietario?: ProyectoRecuperadoPropietarioDto;
		siniestralidad?: {
			metodoSinco?: string;
			codigoCompania?: string;
			polizaCompania?: string;
			aniosCompaniaAnterior?: number;
			numeroSiniestros?: number;
		};
		vehiculos?: ProyectoRecuperadoVehiculoDto;
	};
	salidaPrecio: {
		datosCotizacion?: {
			identificadorCotizacion?: number;
			versionCotizacion?: number;
			numeroCotizacion?: number;
			codigoCombinacion?: string;
			codigoPeriodicidad?: string;
			escenarioSeleccionado?: string;
		};
		escenarios?: ProyectoRecuperadoEscenarioDto[];
	};
	pago?: { codigoMedioPago?: string; numeroCuenta?: string; SWCOBMED?: string };
}

interface ProyectoRecuperadoPersonaBaseDto {
	tipoIdentificador?: string;
	identificador?: string;
	nombre?: string;
	apellido1?: string;
	apellido2?: string;
	sexo?: string;
	codigoTipoVia?: string;
	codigoPostal?: string;
	localidad?: string;
	codigoProvincia?: string;
	pais?: string;
	telefonoMovil?: string;
	email?: string;
	nombreCalle?: string;
	complemento?: string;
}

export interface ProyectoRecuperadoTomadorDto extends ProyectoRecuperadoPersonaBaseDto {
	codigo?: string;
	fechNaci?: string;
}

export interface ProyectoRecuperadoConductorDto extends ProyectoRecuperadoPersonaBaseDto {
	tipoCarne?: string;
	fechaNacimiento?: string;
	fechaCarne?: string;
	tipoRelacion?: string;
	conductorHabitual?: boolean;
}

export interface ProyectoRecuperadoPropietarioDto extends ProyectoRecuperadoPersonaBaseDto {
	fechaNacimiento?: string;
}

export interface ProyectoRecuperadoVehiculoDto {
	matricula?: string;
	isMatriculaPersonalizada?: boolean;
	matriculaPersonalizada?: string;
	bastidor?: string;
	fechaMatriculacion?: string;
	codigoBase7?: string;
	codigoUso?: string;
	accesorios?: Array<{
		idAccesorio?: string;
		descripcion?: string;
		tipoAccesorio?: string;
		importe?: number;
		isMusical?: boolean;
	}>;
	remolque?: boolean;
	carrozado?: string;
}

export interface ProyectoRecuperadoEscenarioDto {
	codigo: string;
	descripcion: string;
	orden: string;
	derogacion: boolean;
	primaTotal: number;
	primerRecibo: number;
	restoRecibos: number;
	franquicia: number | null;
	agrupacion: { codigo: string; descripcion: string; orden: number; codigoRelacion: string };
	coberturasObligatorias?: Array<{ codigo: string; descripcion: string; codigoRelacion: string }>;
	coberturasOpcionales?: Array<{
		codigo: string;
		descripcion: string;
		codigoRelacion: string;
		contratada: boolean;
		prima?: number;
	}>;
}
