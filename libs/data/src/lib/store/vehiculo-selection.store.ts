import { Injectable, inject, signal, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpErrorResponse } from '@angular/common/http';
import { EMPTY, Subject, catchError, map, switchMap } from 'rxjs';
import { NotificationBusService, parseToIso, Marca, Modelo, createInitialVehiculoStateData, createInitialVehiculoUiState, VehiculoStateData, VehiculoUiState, VersionVehiculo } from '@mnv-autos/shared';

import { VehiculoCatalogoStore } from './vehiculo-catalogo.store';
import { VehiculoCatalogoService } from '../services/api/vehiculo-catalogo.service';
import { ValidacionMatriculaService } from '../services/api/validacion-matricula.service';
import { mapVersionsToCarVersions } from '../mappers/version.mapper';
import { ApiVehiculoResponse } from '../dtos/busqueda-vehiculo.dto';

import { IPageStore } from '../models/page-store.interface';

@Injectable({ providedIn: 'root' })
export class VehiculosSelectionStore implements IPageStore<VehiculoStateData> {
	private readonly api = inject(VehiculoCatalogoService);
	private readonly validacionMatriculaApi = inject(ValidacionMatriculaService);
	private readonly catalogoStore = inject(VehiculoCatalogoStore);
	private readonly notifyBus = inject(NotificationBusService);
	private readonly destroyRef = inject(DestroyRef);

	// Core Transactional State Data
	private readonly _state = signal<VehiculoStateData>(createInitialVehiculoStateData());
	public readonly state = this._state.asReadonly();

	// Consolidated UI Status Flags
	private readonly _ui = signal<VehiculoUiState>(createInitialVehiculoUiState());

	public readonly isSearching = computed(() => this._ui().isSearching);
	public readonly errorMsg = computed(() => this._ui().errorMsg);
	public readonly matriculaValidationError = computed(() => this._ui().matriculaValidationError);
	public readonly isVersionConfirmada = computed(() => this._ui().isVersionConfirmada);
	public readonly matriculaEntrada = computed(() => this._ui().matriculaDraft ?? this._state().matricula ?? '');

	public readonly marcaYModelo = computed(() => {
		const current = this._state();
		if (!current?.marcaSeleccionada || !current?.modeloSeleccionado) return '';
		return `${current.marcaSeleccionada.nombre} ${current.modeloSeleccionado.nombre}`;
	});

	public readonly isComplete = computed(() => {
		const data = this._state();
		const ui = this._ui();

		const camposBasicosOk =
			!!(data.matricula || data.bastidor || (data.marcaSeleccionada && data.modeloSeleccionado)) &&
			!!data.versionSeleccionada &&
			(this.catalogoStore.tiposCarroceriaCatalog().length === 0 || !!data.carroceriaSeleccionada);

		const tipoUsoValido = !!data.tipoUso && (data.tipoUso !== 'OTROS_USOS' || !!data.usoOtrosSelected);
		const fechaMatriculacionValida = !!data.fechaPrimeraMatriculacion?.trim();
		const tieneRemolqueValido = data.tieneRemolque !== undefined && data.tieneRemolque !== null;

		return (
			!ui.isSearching &&
			!ui.matriculaValidationError &&
			camposBasicosOk &&
			tipoUsoValido &&
			fechaMatriculacionValida &&
			tieneRemolqueValido &&
			ui.accesoriosConfirmados
		);
	});

	private readonly lookupTrigger$ = new Subject<{ metodo: 'MATRICULA' | 'BASTIDOR'; valor: string }>();

	constructor() {
		this._initLookupPipeline();
	}

	/**
	 * Updates the transactional state with control to suppress downstream step reset broadcasts.
	 * @param updatedFields Subset of vehicle fields to merge.
	 * @param options Object configuration option to switch event messaging off.
	 */
	public updateData(updatedFields: Partial<VehiculoStateData>): void {
		this._state.update((current) => ({ ...(current || {}), ...updatedFields }));
	}

	public onMatriculaChanged(valor: string): void {
		if (valor === this.matriculaEntrada()) return;

		this._ui.update((ui) => ({ ...ui, matriculaDraft: valor, matriculaValidationError: null }));
	}

	public seleccionarMarcaManual(marcaId: string): void {
		this.clearCatalogsAndSelections('TAB');
		const marcaObj = this.catalogoStore.marcasCatalog().find((m) => m.id === marcaId) || null;
		this.updateData({ marcaSeleccionada: marcaObj, tipoFlujo: 'MANUAL' });
		if (marcaId) this.catalogoStore.cargarModelos(marcaId);
	}

	public seleccionarModeloManual(modeloId: string): void {
		const modeloObj = this.catalogoStore.modelosCatalog().find((m) => m.id === modeloId) || null;
		this.clearCatalogsAndSelections('MODELO');
		this.updateData({ modeloSeleccionado: modeloObj });
		if (modeloId) this.catalogoStore.cargarVersiones(modeloId);
	}

	public seleccionarVersionManual(version: VersionVehiculo): void {
		this.clearCatalogsAndSelections('VERSION');
		this.updateData({ versionSeleccionada: version });
		this._ejecutarCargaDependenciasVersion(version);
	}

	public rehidratarVersionSilenciosamente(version: VersionVehiculo): void {
		this.updateData({ versionSeleccionada: version });
		this._ejecutarCargaDependenciasVersion(version);
	}

	private _ejecutarCargaDependenciasVersion(version: VersionVehiculo): void {
		this.setIsVersionConfirmada(true);

		const versionIdNum = Number(version.id);
		const tipoVehiculoNum = Number(version.tipoVehiculo);
		const codigoActividadNum = Number(version.codigoActividad);

		if (versionIdNum) {
			this.catalogoStore.cargarAccesorios(versionIdNum);
			if (codigoActividadNum) {
				this.catalogoStore.cargarTiposCarrozado(tipoVehiculoNum, codigoActividadNum);
			}
		}
	}

	public buscarPorMatriculaOBastidor(metodo: 'MATRICULA' | 'BASTIDOR', valor: string): void {
		const valorFinal = valor.trim();
		if (!valorFinal) return;

		if (metodo === 'MATRICULA' && valorFinal !== this.matriculaEntrada().trim()) {
			this.onMatriculaChanged(valorFinal);
		}

		const ui = this._ui();
		const data = this._state();
		if (ui.cacheMetodo === metodo && ui.cacheValorBusqueda === valorFinal && data.versionesDisponibles.length > 0) {
			return;
		}

		this._ui.update((current) => ({ ...current, isSearching: true, errorMsg: null, matriculaValidationError: null }));
		this.lookupTrigger$.next({ metodo, valor: valorFinal });
	}

	private _initLookupPipeline(): void {
		this.lookupTrigger$
			.pipe(
				switchMap(({ metodo, valor }) => {
					if (metodo === 'BASTIDOR') {
						return this.api.buscarPorMatricula(metodo, valor).pipe(
							map((apiData) => ({ apiData, valorBusqueda: valor, metodo })),
							catchError((err) => {
								this._procesarErrorBusqueda(err);
								return EMPTY;
							})
						);
					}

					return this.validacionMatriculaApi.validar(valor).pipe(
						catchError(() => {
							this._setMatriculaValidationError('matricula_validation_error', valor);
							return EMPTY;
						}),
						switchMap((validacion) => {
							if (!validacion?.valida) {
								this._setMatriculaValidationError(
									validacion?.valida === false ? 'matricula_invalid_message' : 'matricula_validation_error',
									valor
								);
								return EMPTY;
							}

							const normalizada = validacion.matriculaNormalizada?.trim();
							if (!normalizada) {
								this._setMatriculaValidationError('matricula_validation_error', valor);
								return EMPTY;
							}

							this._ui.update((current) => ({ ...current, matriculaDraft: normalizada }));

							if (this._state().matricula !== normalizada) {
								this.updateData({ matricula: normalizada, tipoFlujo: 'MATRICULA' });
							}

							return this.api
								.buscarPorMatricula('MATRICULA', normalizada)
								.pipe(map((apiData) => ({ apiData, valorBusqueda: normalizada, metodo })));
						}),
						catchError((err) => {
							this._procesarErrorBusqueda(err);
							return EMPTY;
						})
					);
				}),
				takeUntilDestroyed(this.destroyRef)
			)
			.subscribe(({ apiData, valorBusqueda, metodo }) => {
				this._procesarBusqueda(metodo, valorBusqueda, apiData);
			});
	}

	private _procesarBusqueda(metodo: 'MATRICULA' | 'BASTIDOR', valor: string, apiData: ApiVehiculoResponse): void {
		if (!apiData?.versiones?.length) {
			const path = 'features.vehiculos.sections.busqueda_vehiculo.notification_messages.not_found_404';
			this._ui.update((ui) => ({ ...ui, isSearching: false, errorMsg: path }));
			this.notifyBus.emit(path, 'error', undefined, true);
			return;
		}

		const firstRaw = apiData.versiones[0];
		const marcaExtraida: Marca = {
			id: firstRaw.marca?.id || '',
			nombre: firstRaw.marca?.nombre || '',
			orden: 0,
			logoUrl: ''
		};
		const modeloExtraido: Modelo = { id: firstRaw.modelo?.id || '', nombre: firstRaw.modelo?.nombre || '' };
		const listadoMapeado = mapVersionsToCarVersions(apiData);
		const defaultId = apiData.versionMasContratada ? String(apiData.versionMasContratada) : null;

		this.catalogoStore.patchCatalogs({
			versionesCatalog: listadoMapeado,
			versionMasContratadaId: defaultId
		});

		this._ui.update((ui) => ({
			...ui,
			isSearching: false,
			cacheMetodo: metodo,
			cacheValorBusqueda: valor,
			isVersionConfirmada: false,
			errorMsg: null,
			accesoriosConfirmados: true
		}));

		this._state.set({
			tipoFlujo: metodo,
			matricula: metodo === 'MATRICULA' ? valor : null,
			bastidor: metodo === 'BASTIDOR' ? valor.toUpperCase() : null,
			marcaSeleccionada: marcaExtraida,
			modeloSeleccionado: modeloExtraido,
			versionSeleccionada: defaultId ? listadoMapeado.find((v) => v.id === defaultId) || null : null,
			versionesDisponibles: listadoMapeado,
			fechaPrimeraMatriculacion: apiData.fechaPrimeraMatriculacion
				? parseToIso(apiData.fechaPrimeraMatriculacion)
				: null,
			tipoDeclaracionAccesorios: 'SOLO_SERIE',
			importeManualAccesorios: null,
			carroceriaSeleccionada: null,
			accesoriosSeleccionados: [],
			tieneRemolque: false,
			tipoUso: null,
			usoOtrosSelected: null
		});
		this.notifyBus.emit(
			'features.vehiculos.sections.busqueda_vehiculo.notification_messages.success_200',
			'success',
			3000,
			true
		);
	}
	private _procesarErrorBusqueda(err: unknown): void {
		const path =
			err instanceof HttpErrorResponse && err.status === 400
				? 'features.vehiculos.sections.busqueda_vehiculo.notification_messages.not_found_404'
				: 'features.vehiculos.sections.busqueda_vehiculo.notification_messages.generic_error';
		this._ui.update((ui) => ({ ...ui, isSearching: false, errorMsg: path }));
		this.notifyBus.emit(path, 'error', undefined, true);
	}
	private _setMatriculaValidationError(error: string, valor: string): void {
		const currentData = this._state();
		if (currentData.matricula || currentData.versionesDisponibles.length > 0) {
			this.clearCatalogsAndSelections('TAB');
		}
		this._ui.update((ui) => ({ ...ui, isSearching: false, matriculaDraft: valor, matriculaValidationError: error }));
	}
	public setAccesoriosConfirmados(value: boolean): void {
		this._ui.update((ui) => ({ ...ui, accesoriosConfirmados: value }));
	}
	public setIsVersionConfirmada(value: boolean): void {
		this._ui.update((ui) => ({ ...ui, isVersionConfirmada: value }));
	}
	public clearCatalogsAndSelections(level: 'TAB' | 'MODELO' | 'VERSION'): void {
		this.catalogoStore.clearCachesAndCatalogs(level);
		if (level === 'TAB') {
			this._ui.set(createInitialVehiculoUiState());
			this._state.set(createInitialVehiculoStateData());
		} else {
			const genericReset = {
				carroceriaSeleccionada: null,
				accesoriosSeleccionados: [],
				tipoDeclaracionAccesorios: 'SOLO_SERIE' as const,
				tieneRemolque: false,
				tipoUso: null,
				usoOtrosSelected: null,
				importeManualAccesorios: null
			};
			this._state.update((current) => ({
				...current,
				...genericReset,
				...(level === 'MODELO' ? { versionSeleccionada: null } : {})
			}));
			this._ui.update((ui) => ({ ...ui, isVersionConfirmada: false }));
		}
	}
	public clear(): void {
		this._ui.set(createInitialVehiculoUiState());
		this._state.set(createInitialVehiculoStateData());
		this.catalogoStore.clearAll();
	}
}
