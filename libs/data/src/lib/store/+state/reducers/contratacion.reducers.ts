import { CotizacionResponseDto } from "../../../dtos/cotizacion.dto";
import { ContratacionSlice } from "../../../models/insurance-state.model";
import { Modalidad } from "../../../models/modalidades.model";
import { GenerarProyectoResponseDto } from '../../../dtos/generar-proyecto.dto';
import { ContratarResponseDto } from '../../../dtos/contratar.dto';

export function registrarModalidadSeleccionada(slice: ContratacionSlice, modalidad: Modalidad): ContratacionSlice {
	return { ...slice, modalidadSeleccionada: modalidad, proyectoGuardado: undefined };
}

export function registrarImporteModalidadSeleccionada(slice: ContratacionSlice, importe: number): ContratacionSlice {
	return { ...slice, importeModalidadSeleccionada: importe, proyectoGuardado: undefined };
}

export function registrarRecalculoPolizaContratacion(slice: ContratacionSlice, ultimosDigitosPoliza: string, modalidadRecalculada: Modalidad): ContratacionSlice {
	return { ...slice, ultimosDigitosPoliza, modalidadSeleccionada: modalidadRecalculada, proyectoGuardado: undefined };
}

export function registrarCoberturasOpcionalesSeleccionadas(slice: ContratacionSlice, codigos: string[]): ContratacionSlice {
	return { ...slice, coberturasOpcionalesSeleccionadas: codigos, proyectoGuardado: undefined };
}

export function registrarSeleccionCoberturasYEscenarios(slice: ContratacionSlice, coberturasSeleccionadas: string[], coberturasPorEscenario: Record<string, string[]>): ContratacionSlice {
	return {
		...slice,
		coberturasOpcionalesSeleccionadas: coberturasSeleccionadas,
		coberturasOpcionalesPorEscenario: coberturasPorEscenario,
		proyectoGuardado: undefined
	};
}

export function registrarCotizacionResponse(slice: ContratacionSlice, cotizacion: CotizacionResponseDto): ContratacionSlice {
	return { ...slice, cotizacion, proyectoGuardado: undefined };
}

export function registrarPeriodicidadPago(slice: ContratacionSlice, periodicidadPago: string): ContratacionSlice {
	return { ...slice, periodicidadPago, proyectoGuardado: undefined };
}

export function registrarProyectoGenerado(
	slice: ContratacionSlice,
	proyecto: GenerarProyectoResponseDto
): ContratacionSlice {
	return { ...slice, proyectoGuardado: proyecto };
}

export function registrarContratacionRealizada(
	slice: ContratacionSlice,
	contratacion: ContratarResponseDto
): ContratacionSlice {
	return { ...slice, contratacionRealizada: contratacion, errorContratacion: false };
}

export function registrarErrorContratacion(slice: ContratacionSlice): ContratacionSlice {
	return { ...slice, contratacionRealizada: undefined, errorContratacion: true };
}

export function registrarDatosBancariosContratacion(slice: ContratacionSlice, fechaEfecto: string, titular: string, iban: string, aceptada: boolean): ContratacionSlice {
	return registrarDatosPagoContratacion(slice, fechaEfecto, titular, iban, aceptada, 'BANC');
}

export function registrarDatosPagoContratacion(
	slice: ContratacionSlice,
	fechaEfecto: string,
	titular: string,
	iban: string,
	aceptada: boolean,
	metodoPago: string,
	metodoPrimerPago?: string,
	metodoPagoDescripcion?: string,
	metodoPrimerPagoDescripcion?: string
): ContratacionSlice {
	return {
		...slice,
		fechaEfectoPoliza: fechaEfecto,
		titularCuentaBancaria: titular,
		iban: iban,
		metodoPago,
		metodoPrimerPago,
		metodoPagoDescripcion,
		metodoPrimerPagoDescripcion,
		aceptaciones: {
			...slice?.aceptaciones,
			privacidadContratacionAceptada: aceptada,
			informacionContractualAceptada: aceptada
		}
	};
}
