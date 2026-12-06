import { BusquedaVehiculo } from "../../../models/busqueda-vehiculo.model";
import { VehiculoSlice } from "../../../models/insurance-state.model";
import { Marca } from "../../../models/marca.model";
import { Modelo } from "../../../models/modelo.model";
import { CarVersion } from '../../../models/version.model';

export function registrarMatriculaNormalizada(slice: VehiculoSlice, matricula: string): VehiculoSlice {
	return { ...slice, matricula };
}

export function registrarVehiculoExitoso(slice: VehiculoSlice, vehiculo: BusquedaVehiculo, matriculaNormalizada?: string): VehiculoSlice {
	return {
		...slice,
		busqueda: vehiculo,
		fechaPrimeraMatriculacion: vehiculo.fechaPrimeraMatriculacion,
		matricula: matriculaNormalizada
	};
}

export function configurarFlujoManual(slice: VehiculoSlice): VehiculoSlice {
	return {
		...slice,
		busqueda: undefined,
		marcaSeleccionada: undefined,
		modeloSeleccionado: undefined,
		versionSeleccionada: undefined,
		versionId: undefined,
		anioInicioFabricacionVersion: undefined,
		matricula: undefined,
		diaPrimerMatricula: undefined,
		mesPrimerMatricula: undefined,
		anioPrimerMatricula: undefined,
		fechaPrimeraMatriculacion: undefined,
		anioPrimeraMatriculacion: undefined
	};
}

export function registrarMarcaSeleccionada(slice: VehiculoSlice, marca: Marca): VehiculoSlice {
	return {
		...slice,
		marcaSeleccionada: marca,
		modeloSeleccionado: undefined,
		versionSeleccionada: undefined,
		versionId: undefined
	};
}

export function registrarModeloSeleccionado(slice: VehiculoSlice, modelo: Modelo): VehiculoSlice {
	return {
		...slice,
		modeloSeleccionado: modelo,
		versionSeleccionada: undefined,
		versionId: undefined
	};
}

export function registrarFechaMatriculacion(slice: VehiculoSlice, mes?: string, anio?: string): VehiculoSlice {
	return { ...slice, mesPrimerMatricula: mes, anioPrimerMatricula: anio };
}

export function registrarFechaPrimeraMatriculacionReal(slice: VehiculoSlice, fecha?: string): VehiculoSlice {
	return { ...slice, fechaPrimeraMatriculacion: fecha };
}

export function registrarDetallesVehiculo(slice: VehiculoSlice, combustible?: string | null, puertas?: string | null, plazas?: string | null): VehiculoSlice {
	return {
		...slice,
		detalles: {
			...slice.detalles,
			combustible: combustible ?? undefined,
			numeroPuertas: puertas ?? undefined,
			numeroPlazas: plazas ?? undefined
		}
	};
}

export function registrarVersionSeleccionada(slice: VehiculoSlice, version: CarVersion): VehiculoSlice {
	return {
		...slice,
		versionId: version.version.id,
		versionSeleccionada: version,
		anioInicioFabricacionVersion: version.anioLanzamiento,
		anioPrimeraMatriculacion: undefined
	};
}

export function registrarAnioPrimeraMatriculacion(slice: VehiculoSlice, anio: string): VehiculoSlice {
	return { ...slice, anioPrimeraMatriculacion: anio };
}

export function registrarMatriculaYFechaOriginal(
	slice: VehiculoSlice,
	matricula: string,
	dia: string,
	mes: string,
	anio: string
): VehiculoSlice {
	return {
		...slice,
		matricula,
		diaPrimerMatricula: dia,
		mesPrimerMatricula: mes,
		anioPrimerMatricula: anio,
		// En flujo manual P21 es la fuente de la fecha elegida/ajustada.
		// No reutilizamos una fecha de una búsqueda previa para cotizaciones posteriores.
		fechaPrimeraMatriculacion: undefined
	};
}
