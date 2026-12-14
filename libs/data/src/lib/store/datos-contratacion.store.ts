import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, catchError, map, switchMap, tap } from 'rxjs';
import { NotificationBusService, SeguroAnteriorState } from '@mnv-autos/shared';
import {
	BeneficiariosState,
	CamposContratacionPersona,
	CamposContratacionTomador,
	createBeneficiarioDesdeTomador,
	createInitialDatosContratacionState,
	createInitialVerificacion,
	DatosContratacionStateData,
	VerificacionSeguroState,
	VerificacionState,
	VerificacionVehiculoState
} from '../models/datos-contratacion.model';
import { IPageStore } from '../models/page-store.interface';
import { POLIZA_ANTERIOR_LOOKUP, POLIZA_VERIFICACION_SIMULADA } from '../services/api/poliza-anterior.service';
import { ValidacionMatriculaService } from '../services/api/validacion-matricula.service';
import { VehiculoCatalogoService } from '../services/api/vehiculo-catalogo.service';
import {
	beneficiarioVacio,
	compararSeguro,
	compararVehiculo,
	DIGITOS_POLIZA_PATTERN,
	validateBeneficiarios,
	validateIntervinienteContratacion,
	validateTomadorContratacion
} from '../validators/datos-contratacion.validator';
import { ConductoresStore, IntervinienteSlot } from './conductores.store';
import { TuClienteStore } from './tu-cliente.store';
import { VehiculosSelectionStore } from './vehiculo-selection.store';

const OK_STATES = ['NO_REQUERIDA', 'COINCIDE'];
const MSG = 'features.produccion.datos_contratacion';

const claveSeguro = (aseguradoraId: string, digitosPoliza: string): string => `${aseguradoraId}:${digitosPoliza}`;

const normalizarVerificacion = <TCampo extends string>(
	verificacion: Partial<VerificacionState<TCampo>>
): VerificacionState<TCampo> => ({
	estado: verificacion.estado ?? 'PENDIENTE',
	diferencias: verificacion.diferencias ?? [],
	valorVerificado: verificacion.valorVerificado ?? ''
});

/**
 * "Datos de contratación": verificaciones que afectan a la prima, beneficiarios y orquestación de la pantalla.
 * Los demás datos que se piden aquí (contacto del tomador, nombre y dirección de propietario y conductores)
 * pertenecen a TuClienteStore y ConductoresStore, que son quienes los guardan.
 */
@Injectable({ providedIn: 'root' })
export class DatosContratacionStore implements IPageStore<DatosContratacionStateData> {
	private readonly notifyBus = inject(NotificationBusService);
	private readonly vehiculosStore = inject(VehiculosSelectionStore);
	private readonly conductoresStore = inject(ConductoresStore);
	private readonly clienteStore = inject(TuClienteStore);
	private readonly validacionMatriculaApi = inject(ValidacionMatriculaService);
	private readonly catalogoApi = inject(VehiculoCatalogoService);
	private readonly polizaLookup = inject(POLIZA_ANTERIOR_LOOKUP);
	private readonly verificacionPolizaSimulada = inject(POLIZA_VERIFICACION_SIMULADA);
	private readonly destroyRef = inject(DestroyRef);

	private readonly _state = signal<DatosContratacionStateData>(createInitialDatosContratacionState());
	public readonly state = this._state.asReadonly();

	private readonly confirmarMatricula$ = new Subject<string>();
	private readonly confirmarSeguro$ = new Subject<{ aseguradoraId: string; digitos: string }>();

	// Visibilidad de las tarjetas que afectan a la prima
	public readonly mostrarVerificacionVehiculo = computed(
		() => this._state().verificacionVehiculo.estado !== 'NO_REQUERIDA'
	);
	public readonly mostrarVerificacionSeguro = computed(
		() => this._state().verificacionSeguro.estado !== 'NO_REQUERIDA'
	);

	public readonly isVerificando = computed(
		() =>
			this._state().verificacionVehiculo.estado === 'VERIFICANDO' ||
			this._state().verificacionSeguro.estado === 'VERIFICANDO'
	);

	public readonly verificacionesOk = computed(() => {
		const { verificacionVehiculo, verificacionSeguro } = this._state();
		return OK_STATES.includes(verificacionVehiculo.estado) && OK_STATES.includes(verificacionSeguro.estado);
	});

	// Lo que se completa en esta pantalla se lee de los stores de cada paso...
	public readonly tomador = this.clienteStore.tomador;
	public readonly intervinientes = this.conductoresStore.intervinientesContratacion;

	public readonly tomadorComplete = computed(() => validateTomadorContratacion(this.clienteStore.tomador()));
	public readonly intervinientesComplete = computed(() =>
		this.conductoresStore
			.intervinientesContratacion()
			.every(({ persona }) => validateIntervinienteContratacion(persona))
	);
	public readonly beneficiariosComplete = computed(() => validateBeneficiarios(this._state().beneficiarios));

	public readonly isComplete = computed(
		() =>
			this._state().inicializado &&
			this.verificacionesOk() &&
			this.tomadorComplete() &&
			this.intervinientesComplete() &&
			this.beneficiariosComplete()
	);

	constructor() {
		this.initMatriculaPipeline();
		this.initSeguroPipeline();
	}

	//#region IPageStore
	/**
	 * Acepta cualquier objeto guardado en sesión: solo se toman los campos vigentes, así un snapshot anterior
	 * (con `tomador` o `intervinientes`, que ya no viven aquí) no ensucia el estado.
	 */
	public updateData(updated: Partial<DatosContratacionStateData>): void {
		const { inicializado, verificacionVehiculo, verificacionSeguro, beneficiarios } = updated;
		this._state.update((current) => ({
			inicializado: inicializado ?? current.inicializado,
			verificacionVehiculo: verificacionVehiculo
				? normalizarVerificacion(verificacionVehiculo)
				: current.verificacionVehiculo,
			verificacionSeguro: verificacionSeguro ? normalizarVerificacion(verificacionSeguro) : current.verificacionSeguro,
			beneficiarios: beneficiarios ?? current.beneficiarios
		}));
	}

	public clear(): void {
		this._state.set(createInitialDatosContratacionState());
	}
	//#endregion

	/** Idempotente: se llama en cada entrada a la pantalla y reajusta el estado con los pasos anteriores. */
	public inicializar(): void {
		const current = this._state();
		const vehiculo = this.vehiculosStore.state();
		const conductores = this.conductoresStore.state();

		// El beneficiario de los daños empieza con los datos del tomador (solo si sigue vacío, para no pisar lo editado).
		// El de la garantía no: solo se muestra al desmarcar "es el mismo", es decir, cuando es otra persona.
		const { danios } = current.beneficiarios;

		this.updateData({
			inicializado: true,
			beneficiarios: {
				...current.beneficiarios,
				danios: beneficiarioVacio(danios) ? createBeneficiarioDesdeTomador(this.clienteStore.tomador()) : danios
			},
			verificacionVehiculo: this.resolverVerificacionVehiculo(current.verificacionVehiculo, vehiculo.matricula),
			verificacionSeguro: this.resolverVerificacionSeguro(current.verificacionSeguro, conductores.seguroAnterior)
		});
	}

	//#region Verificaciones
	public confirmarMatricula(matricula: string): void {
		const valor = matricula.trim();
		if (!valor) return;
		this.patchVerificacionVehiculo({ estado: 'VERIFICANDO', diferencias: [] });
		this.confirmarMatricula$.next(valor);
	}

	public confirmarSeguro(aseguradoraId: string, digitos: string): void {
		if (!aseguradoraId || !DIGITOS_POLIZA_PATTERN.test(digitos)) return;
		this.patchVerificacionSeguro({ estado: 'VERIFICANDO', diferencias: [] });
		this.confirmarSeguro$.next({ aseguradoraId, digitos });
	}

	/** El usuario ha modificado el dato a verificar: el resultado anterior deja de ser válido. */
	public reiniciarVerificacionVehiculo(): void {
		this.patchVerificacionVehiculo({ estado: 'PENDIENTE', diferencias: [], valorVerificado: '' });
	}

	public reiniciarVerificacionSeguro(): void {
		this.patchVerificacionSeguro({ estado: 'PENDIENTE', diferencias: [], valorVerificado: '' });
	}
	//#endregion

	//#region Setters
	// ...y solo se escribe en ellos lo que esta pantalla pide (el resto no se puede modificar desde aquí).
	public actualizarTomador(cambios: Partial<CamposContratacionTomador>): void {
		this.clienteStore.updateTomador(cambios);
	}

	public actualizarPersona(slot: IntervinienteSlot, cambios: Partial<CamposContratacionPersona>): void {
		this.conductoresStore.actualizarPersonaContratacion(slot, cambios);
	}

	public actualizarBeneficiarios(patch: Partial<BeneficiariosState>): void {
		this.updateData({ beneficiarios: { ...this._state().beneficiarios, ...patch } });
	}
	//#endregion

	//#region Pipelines
	private initMatriculaPipeline(): void {
		const onError = () => {
			this.patchVerificacionVehiculo({ estado: 'ERROR', diferencias: [], valorVerificado: '' });
			this.notifyBus.emit(`${MSG}.vehiculo.error_generico`, 'error', undefined, true);
			return EMPTY;
		};

		this.confirmarMatricula$
			.pipe(
				switchMap((valor) =>
					this.validacionMatriculaApi.validar(valor).pipe(
						switchMap((validacion) => {
							const normalizada = validacion?.matriculaNormalizada?.trim();
							if (!validacion?.valida || !normalizada) return onError();
							return this.catalogoApi
								.buscarPorMatricula('MATRICULA', normalizada)
								.pipe(map((apiData) => ({ apiData, normalizada })));
						}),
						catchError(() => onError())
					)
				),
				takeUntilDestroyed(this.destroyRef)
			)
			.subscribe(({ apiData, normalizada }) => {
				const diferencias = compararVehiculo(this.vehiculosStore.state(), apiData);
				if (diferencias.length === 0) {
					this.vehiculosStore.updateData({ matricula: normalizada });
					this.patchVerificacionVehiculo({ estado: 'COINCIDE', diferencias: [], valorVerificado: normalizada });
				} else {
					this.patchVerificacionVehiculo({ estado: 'NO_COINCIDE', diferencias, valorVerificado: '' });
				}
			});
	}

	private initSeguroPipeline(): void {
		this.confirmarSeguro$
			.pipe(
				switchMap(({ aseguradoraId, digitos }) =>
					this.polizaLookup.consultar(aseguradoraId, digitos).pipe(
						tap((poliza) => {
							const seguro = this.conductoresStore.state().seguroAnterior;
							const diferencias = this.verificacionPolizaSimulada ? [] : compararSeguro(seguro, poliza);
							if (diferencias.length === 0) {
								this.conductoresStore.actualizarSeguroAnterior({ ...seguro, aseguradoraId, digitosPoliza: digitos });
								this.patchVerificacionSeguro({
									estado: 'COINCIDE',
									diferencias: [],
									valorVerificado: claveSeguro(aseguradoraId, digitos)
								});
							} else {
								this.patchVerificacionSeguro({ estado: 'NO_COINCIDE', diferencias, valorVerificado: '' });
							}
						}),
						catchError(() => {
							this.patchVerificacionSeguro({ estado: 'ERROR', diferencias: [], valorVerificado: '' });
							this.notifyBus.emit(`${MSG}.seguro.error_generico`, 'error', undefined, true);
							return EMPTY;
						})
					)
				),
				takeUntilDestroyed(this.destroyRef)
			)
			.subscribe();
	}
	//#endregion

	//#region Helpers
	private patchVerificacionVehiculo(patch: Partial<VerificacionVehiculoState>): void {
		this.updateData({ verificacionVehiculo: { ...this._state().verificacionVehiculo, ...patch } });
	}

	private patchVerificacionSeguro(patch: Partial<VerificacionSeguroState>): void {
		this.updateData({ verificacionSeguro: { ...this._state().verificacionSeguro, ...patch } });
	}

	private resolverVerificacionVehiculo(
		previa: VerificacionVehiculoState,
		matriculaEstado: string | null | undefined
	): VerificacionVehiculoState {
		const matricula = matriculaEstado?.trim() ?? '';

		if (previa.estado === 'COINCIDE' && matricula && previa.valorVerificado === matricula) return previa;

		if (matricula) return { estado: 'NO_REQUERIDA', diferencias: [], valorVerificado: '' };

		return previa.estado === 'NO_REQUERIDA' || previa.estado === 'COINCIDE' ? createInitialVerificacion() : previa;
	}

	private resolverVerificacionSeguro(
		previa: VerificacionSeguroState,
		seguro: SeguroAnteriorState
	): VerificacionSeguroState {
		const digitosInformados = DIGITOS_POLIZA_PATTERN.test(seguro.digitosPoliza);
		const noRequerida = seguro.seguroAnterior !== true || digitosInformados;

		if (
			previa.estado === 'COINCIDE' &&
			digitosInformados &&
			previa.valorVerificado === claveSeguro(seguro.aseguradoraId, seguro.digitosPoliza)
		) {
			return previa;
		}

		if (noRequerida) return { estado: 'NO_REQUERIDA', diferencias: [], valorVerificado: '' };

		return previa.estado === 'NO_REQUERIDA' || previa.estado === 'COINCIDE' ? createInitialVerificacion() : previa;
	}
	//#endregion
}
