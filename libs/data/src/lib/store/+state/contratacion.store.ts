import { Injectable, inject, computed } from '@angular/core';
import { CorePersistenceStore } from './core-persistence.store';
import * as Reducers from './reducers/contratacion.reducers';
import { CotizacionResponseDto } from '../../dtos/cotizacion.dto';
import { Modalidad } from '../../models/modalidades.model';
import { GenerarProyectoResponseDto } from '../../dtos/generar-proyecto.dto';
import { ContratarResponseDto } from '../../dtos/contratar.dto';

@Injectable({ providedIn: 'root' })
export class ContratacionStore {
	private readonly coreStore = inject(CorePersistenceStore);

	readonly state = computed(() => this.coreStore.globalSnapshot().contratacion);

	confirmarModalidadSeleccionada(modalidad: Modalidad): void {
		this.coreStore.updateGlobalSlice((state) => ({
			...state,
			contratacion: Reducers.registrarModalidadSeleccionada(state.contratacion, modalidad)
		}));
	}

	guardarImporteModalidadSeleccionada(importe: number): void {
		this.coreStore.updateGlobalSlice((state) => ({
			...state,
			contratacion: Reducers.registrarImporteModalidadSeleccionada(state.contratacion, importe)
		}));
	}

	guardarRecalculoPolizaContratacion(ultimosDigitosPoliza: string, modalidadRecalculada: Modalidad): void {
		this.coreStore.updateGlobalSlice((state) => ({
			...state,
			contratacion: Reducers.registrarRecalculoPolizaContratacion(
				state.contratacion,
				ultimosDigitosPoliza,
				modalidadRecalculada
			)
		}));
	}

	guardarCoberturasOpcionalesSeleccionadas(codigosCoberturas: string[]): void {
		this.coreStore.updateGlobalSlice((state) => ({
			...state,
			contratacion: Reducers.registrarCoberturasOpcionalesSeleccionadas(state.contratacion, codigosCoberturas)
		}));
	}

	guardarSeleccionCoberturasYEscenarios(
		coberturasSeleccionadas: string[],
		coberturasPorEscenario: Record<string, string[]>
	): void {
		this.coreStore.updateGlobalSlice((state) => ({
			...state,
			contratacion: Reducers.registrarSeleccionCoberturasYEscenarios(
				state.contratacion,
				coberturasSeleccionadas,
				coberturasPorEscenario
			)
		}));
	}

	guardarCotizacionResponse(cotizacion: CotizacionResponseDto): void {
		this.coreStore.updateGlobalSlice((state) => ({
			...state,
			metadata: { ...state.metadata, requiereRecotizacion: false },
			contratacion: Reducers.registrarCotizacionResponse(state.contratacion, cotizacion)
		}));
	}

	guardarPeriodicidadPago(periodicidadPago: string): void {
		this.coreStore.updateGlobalSlice((state) => ({
			...state,
			contratacion: Reducers.registrarPeriodicidadPago(state.contratacion, periodicidadPago)
		}));
	}

	guardarProyectoGenerado(proyecto: GenerarProyectoResponseDto): void {
		this.coreStore.updateGlobalSlice((state) => ({
			...state,
			contratacion: Reducers.registrarProyectoGenerado(state.contratacion, proyecto)
		}));
	}

	guardarContratacionRealizada(contratacion: ContratarResponseDto): void {
		this.coreStore.updateGlobalSlice((state) => ({
			...state,
			contratacion: Reducers.registrarContratacionRealizada(state.contratacion, contratacion)
		}));
	}

	guardarErrorContratacion(): void {
		this.coreStore.updateGlobalSlice((state) => ({
			...state,
			contratacion: Reducers.registrarErrorContratacion(state.contratacion)
		}));
	}

	guardarDatosBancariosContratacion(
		fechaEfectoPoliza: string,
		titularCuenta: string,
		iban: string,
		privacidadAceptada: boolean
	): void {
		this.coreStore.updateGlobalSlice((state) => ({
			...state,
			contratacion: Reducers.registrarDatosBancariosContratacion(
				state.contratacion,
				fechaEfectoPoliza,
				titularCuenta,
				iban,
				privacidadAceptada
			)
		}));
	}

	guardarDatosPagoContratacion(
		fechaEfectoPoliza: string,
		titularCuenta: string,
		iban: string,
		privacidadAceptada: boolean,
		metodoPago: string,
		metodoPrimerPago?: string,
		metodoPagoDescripcion?: string,
		metodoPrimerPagoDescripcion?: string
	): void {
		this.coreStore.updateGlobalSlice((state) => ({
			...state,
			contratacion: Reducers.registrarDatosPagoContratacion(
				state.contratacion,
				fechaEfectoPoliza,
				titularCuenta,
				iban,
				privacidadAceptada,
				metodoPago,
				metodoPrimerPago,
				metodoPagoDescripcion,
				metodoPrimerPagoDescripcion
			)
		}));
	}
}
