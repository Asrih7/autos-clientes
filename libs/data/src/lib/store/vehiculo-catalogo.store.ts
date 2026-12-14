import { Injectable, inject, signal, computed, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { VehiculoCatalogoService } from '../services/api/vehiculo-catalogo.service';
import { mapAndSortMarcasDomain } from '../mappers/marca.mapper';
import { mapVersionsToCarVersions } from '../mappers/version.mapper';

import { NotificationBusService, Accesorio, CarroceriaOption, Marca, Modelo, VersionVehiculo } from '@mnv-autos/shared';
import { HttpErrorResponse } from '@angular/common/http';
import { TipoUsoDomain } from '../models/tipo-uso.model';
import { ApiTipoUsoRequest } from '../dtos/tipo-uso.dto';

export interface CatalogoState {
	marcasCatalog: Marca[];
	modelosCatalog: Modelo[];
	versionesCatalog: VersionVehiculo[];
	tiposCarroceriaCatalog: CarroceriaOption[];
	tiposUsoCatalog: TipoUsoDomain[];
	accesoriosCatalog: Accesorio[];
	versionMasContratadaId: string | null;
	isLoadingMarcas: boolean;
	isLoadingModelos: boolean;
	isLoadingVersiones: boolean;
	isLoadingCarrocerias: boolean;
	isLoadingTiposUso: boolean;
	isLoadingAccesorios: boolean;
}

export const createInitialCatalogoState = (): CatalogoState => ({
	marcasCatalog: [],
	modelosCatalog: [],
	versionesCatalog: [],
	tiposCarroceriaCatalog: [],
	tiposUsoCatalog: [],
	accesoriosCatalog: [],
	versionMasContratadaId: null,
	isLoadingMarcas: false,
	isLoadingModelos: false,
	isLoadingVersiones: false,
	isLoadingCarrocerias: false,
	isLoadingTiposUso: false,
	isLoadingAccesorios: false
})

@Injectable({ providedIn: 'root' })
export class VehiculoCatalogoStore {
	private readonly api = inject(VehiculoCatalogoService);
	private readonly notifyBus = inject(NotificationBusService);
	private readonly destroyRef = inject(DestroyRef);

	private readonly _state = signal<CatalogoState>(createInitialCatalogoState());

	// Read-only catalog slices
	readonly marcasCatalog = computed(() => this._state().marcasCatalog);
	readonly modelosCatalog = computed(() => this._state().modelosCatalog);
	readonly versionesCatalog = computed(() => this._state().versionesCatalog);
	readonly tiposCarroceriaCatalog = computed(() => this._state().tiposCarroceriaCatalog);
	readonly tiposUsoCatalog = computed(() => this._state().tiposUsoCatalog);
	readonly accesoriosCatalog = computed(() => this._state().accesoriosCatalog);
	readonly versionMasContratadaId = computed(() => this._state().versionMasContratadaId);

	readonly isLoadingMarcas = computed(() => this._state().isLoadingMarcas);
	readonly isLoadingModelos = computed(() => this._state().isLoadingModelos);
	readonly isLoadingVersiones = computed(() => this._state().isLoadingVersiones);
	readonly isLoadingCarrocerias = computed(() => this._state().isLoadingCarrocerias);
	readonly isLoadingTiposUso = computed(() => this._state().isLoadingTiposUso);
	readonly isLoadingAccesorios = computed(() => this._state().isLoadingAccesorios);

	// Internal Caches
	private _cachedMarcaId: string | null = null;
	private _cachedModeloId: string | null = null;
	private _cacheVersionId: number | null = null;
	private _cachetipoVehiculo: number | null = null;
	private _cachecodActividad: number | null = null;
	private _cachedTipoUsoRequest: string | null = null;

	public cargarMarcas(tipoVehiculo?: number): void {
		if (this._state().marcasCatalog.length > 0) return;
		this._patchState({ isLoadingMarcas: true });

		this.api
			.obtenerMarcas(tipoVehiculo)
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: (apiMarcas) =>
					this._patchState({ marcasCatalog: mapAndSortMarcasDomain(apiMarcas), isLoadingMarcas: false }),
				error: () => {
					this._patchState({ isLoadingMarcas: false });
					this.notifyBus.emit(
						'features.vehiculos.sections.busqueda_vehiculo.notification_messages.cargar_marcas_error',
						'error',
						undefined,
						true
					);
				}
			});
	}

	public cargarModelos(marcaId: string): void {
		if (this._cachedMarcaId === marcaId) return;
		this._patchState({ isLoadingModelos: true });

		this.api
			.obtenerModelos(marcaId)
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: (modelosDomain) => {
					this._cachedMarcaId = marcaId;
					this._patchState({ modelosCatalog: modelosDomain, isLoadingModelos: false });
				},
				error: () => {
					this._patchState({ isLoadingModelos: false });
					this.notifyBus.emit(
						'features.vehiculos.sections.busqueda_vehiculo.notification_messages.cargar_modelos_error',
						'error',
						undefined,
						true
					);
				}
			});
	}

	public cargarVersiones(idModelo: string): void {
		if (this._cachedModeloId === idModelo) return;
		this._patchState({ isLoadingVersiones: true });

		this.api
			.obtenerVersionesPorModelo(idModelo)
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: (dtoData) => {
					this._cachedModeloId = idModelo;
					this._patchState({
						versionMasContratadaId: dtoData.versionMasContratada.toString(),
						versionesCatalog: mapVersionsToCarVersions(dtoData),
						isLoadingVersiones: false
					});
				},
				error: () => {
					this._patchState({ isLoadingVersiones: false });
					this.notifyBus.emit(
						'features.vehiculos.sections.confirmacion_version.notification_messages.cargar_versiones_error',
						'error',
						undefined,
						true
					);
				}
			});
	}

	public cargarTiposCarrozado(tipoVehiculo: number, codigoActividad: number): void {
		if (this._cachetipoVehiculo === tipoVehiculo && this._cachecodActividad === codigoActividad) return;
		if (this._state().tiposCarroceriaCatalog.length > 0) return;

		this._patchState({ isLoadingCarrocerias: true });

		this.api
			.obtenerTiposCarrozado(tipoVehiculo, codigoActividad)
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: (carrocerias) => {
					this._cachetipoVehiculo = tipoVehiculo;
					this._cachecodActividad = codigoActividad;
					this._patchState({ tiposCarroceriaCatalog: carrocerias, isLoadingCarrocerias: false });
				},
				error: (err: HttpErrorResponse) => {
					this._patchState({ isLoadingCarrocerias: false });
					if (err.status !== 400) {
						this.notifyBus.emit(
							'features.vehiculos.sections.detalle_vehiculo.notification_messages.cargar_carrocerias_error',
							'error',
							undefined,
							true
						);
					}
				}
			});
	}

	public cargarTiposUso(requestPayload: ApiTipoUsoRequest): void {
		const requestCacheKey = JSON.stringify(requestPayload);

		// If payload matches last call and records are already present, bypass network fetch
		if (this._cachedTipoUsoRequest === requestCacheKey && this._state().tiposUsoCatalog.length > 0) return;

		this._patchState({ isLoadingTiposUso: true });

		this.api
			.obtenerTiposUso(requestPayload)
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: (tiposUso) => {
					this._cachedTipoUsoRequest = requestCacheKey;
					this._patchState({
						tiposUsoCatalog: tiposUso,
						isLoadingTiposUso: false
					});
				},
				error: (err: HttpErrorResponse) => {
					this._patchState({ isLoadingTiposUso: false });
					if (err.status !== 400) {
						this.notifyBus.emit(
							'features.vehiculos.sections.detalle_vehiculo.notification_messages.cargar_tipos_uso_error',
							'error',
							undefined,
							true
						);
					}
				}
			});
	}

	public cargarAccesorios(versionId: number): void {
		if (this._cacheVersionId === versionId) return;
		this._patchState({ isLoadingAccesorios: true });

		this.api
			.obtenerAccesoriosPorVersion(versionId)
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: (accesorios) => {
					this._cacheVersionId = versionId;
					this._patchState({ accesoriosCatalog: accesorios, isLoadingAccesorios: false });
				},
				error: () => {
					this._patchState({ isLoadingAccesorios: false });
					this.notifyBus.emit(
						'features.vehiculos.sections.accesorios.notification_messages.cargar_accesorios_error',
						'error',
						undefined,
						true
					);
				}
			});
	}

	public patchCatalogs(slice: Partial<CatalogoState>): void {
		this._patchState(slice);
	}

	public clearCachesAndCatalogs(level: 'TAB' | 'MODELO' | 'VERSION'): void {
		if (level === 'TAB') {
			this._cachedMarcaId = null;
			this._cachedModeloId = null;
			this._cacheVersionId = null;
			this._cachedTipoUsoRequest = null;
			this._cachetipoVehiculo = null;
			this._cachecodActividad = null;
			this._patchState({
				modelosCatalog: [],
				versionesCatalog: [],
				tiposCarroceriaCatalog: [],
				tiposUsoCatalog: [],
				accesoriosCatalog: [],
				versionMasContratadaId: null
			});
		} else if (level === 'MODELO') {
			this._cachedModeloId = null;
			this._cacheVersionId = null;
			this._cachedTipoUsoRequest = null;
			this._patchState({
				versionesCatalog: [],
				tiposCarroceriaCatalog: [],
				tiposUsoCatalog: [],
				accesoriosCatalog: [],
				versionMasContratadaId: null
			});
		} else if (level === 'VERSION') {
			this._cacheVersionId = null;
			this._cachedTipoUsoRequest = null;
			this._patchState({
				tiposCarroceriaCatalog: [],
				tiposUsoCatalog: [],
				accesoriosCatalog: []
			});
		}
	}

	public clearAll(): void {
		this._cachedMarcaId = null;
		this._cachedModeloId = null;
		this._cacheVersionId = null;
		this._cachetipoVehiculo = null;
		this._cachecodActividad = null;
		this._state.set({
			marcasCatalog: [],
			modelosCatalog: [],
			versionesCatalog: [],
			tiposCarroceriaCatalog: [],
			tiposUsoCatalog: [],
			accesoriosCatalog: [],
			versionMasContratadaId: null,
			isLoadingMarcas: false,
			isLoadingModelos: false,
			isLoadingVersiones: false,
			isLoadingCarrocerias: false,
			isLoadingTiposUso: false,
			isLoadingAccesorios: false
		});
	}

	private _patchState(slice: Partial<CatalogoState>): void {
		this._state.update((curr) => ({ ...curr, ...slice }));
	}
}
