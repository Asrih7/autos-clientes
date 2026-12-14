import { DropdownOption } from '@mnv-autos/shared';

export interface IntervinienteResumen {
	nombre: string;
	documento: string;
	fechaNacimiento: string;
	tipoCarnet?: string;
	edadObtencion?: string;
	tratamiento?: string;
	telefono?: string;
	/** Solo el tomador. */
	email?: string;
	/** Solo el tomador: idioma de la documentación. */
	idioma?: string;
	/** Solo para personas distintas del tomador: indica si comparten su dirección. */
	mismaDireccionTomador?: boolean;
	/** Dirección ya formateada; ausente si la persona no tiene dirección. */
	direccion?: DireccionResumen;
}

export interface DireccionResumen {
	direccion: string;
	codigoPostal: string;
	localidad: string;
	provincia: string;
}

export interface BeneficiarioResumen {
	nombre: string;
	documento: string;
	nacionalidad: string;
}

export interface CoberturaOpcionalResumen {
	label: string;
	precio: string;
}

/**
 * Modelo estricto para el tipado de la señal de renderizado del Resumen
 */
export interface ResumenViewData {
	/** Beneficiarios introducidos en "Datos de contratación". */
	beneficiarios?: { danios: BeneficiarioResumen; garantia: BeneficiarioResumen; mismoBeneficiario: boolean };
	tomadorNombre: string;
	vehiculoResumen: string;
	modalidad: string;
	primaTotal: string;
	inicioCobertura: string;
	finCobertura: string;
	cliente: {
		nombre: string;
		documento: string;
		fechaNacimiento: string;
		nacionalidad: string;
		direccion: string;
		codigoPostal: string;
		localidad: string;
	};
	vehiculo: {
		version: string;
		fechaMatriculation: string;
		remolque: string;
		carroceria: string;
		uso: string;
		accesoriosDeclarados: string;
	};
	intervinientes: {
		tomador: IntervinienteResumen;
		/** El tomador es también propietario / conductor habitual: decide el título de su línea. */
		tomadorEsPropietario: boolean;
		tomadorEsConductorHabitual: boolean;
		/** Solo presente si el propietario es una persona distinta del tomador. */
		propietario?: IntervinienteResumen;
		/** Solo presente si el conductor habitual es una persona distinta del tomador. */
		conductorHabitual?: IntervinienteResumen;
		conductoresOcasionales: IntervinienteResumen[];
	};
	coberturas: {
		modalidad: string;
		fraccionamiento: DropdownOption;
		incluidas: string[];
		opcionales: CoberturaOpcionalResumen[];
	};
}
