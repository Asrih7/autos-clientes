import { computed, DestroyRef, effect, inject, Injectable, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { HttpErrorResponse } from "@angular/common/http";
import { catchError, EMPTY, map, Subject, switchMap } from "rxjs";
import { createEmptyDireccion, Direccion, DropdownOption, esEmpresa, NotificationBusService, parseToIso, TipoDocumentoCliente, toDocumentType, toTipoDocumentoCliente, validateSearchDocument, createInitialVehiculoStateData, createInitialVehiculoUiState, VehiculoStateData, VehiculoUiState, Marca, Modelo, VersionVehiculo, createInitialIntervinientesState, Intervinientes, Person, createInitialSeguroAnteriorState, SeguroAnteriorState, AltaState, createInitialPersistedAltaState } from "@mnv-autos/shared";
// dtos
import { ApiVehiculoResponse } from "../../dtos/busqueda-vehiculo.dto";
import { ApiAniosAseguradoResponse, ApiNumeroSiniestrosResponse } from "../../dtos/seguro-anterior.dto";
// models
import { ClienteStateData, createInitialClienteStateData, FLUJO_BUSQUEDA } from '../../models/cliente-state.model';

import { CAMPOS_KEYS } from "../../models/configuracion.model";
import { SIMULATION_STORAGE_KEY, SimulationSnapshot } from "../../models/insurance-session.model";
// mappers
import { mapClienteDtoToDomain } from "../../mappers/cliente.mapper";
import { mapVersionsToCarVersions } from "../../mappers/version.mapper";
import { mapTiposCarnet } from "../../mappers/conductores.mapper";
import { mapToAniosAseguradoDomain, mapToNumeroSiniestrosDomain } from "../../mappers/seguro-anterior.mapper";
import { restoreAltaState, serializeAlta } from "../../mappers/alta.mapper";
import { combinarIntervinientes, separarIntervinientes } from "../../mappers/intervinientes.mapper";
// stores
import { VehiculoCatalogoStore } from "../vehiculo-catalogo.store";
import { ConductoresStateData } from "../conductores.store";
import { ConfiguracionTransversalStore } from "../configuration-transversal.store";
// services
import { ClienteApiService } from "../../services/api/cliente-api.service";
import { VehiculoCatalogoService } from "../../services/api/vehiculo-catalogo.service";
import { ValidacionMatriculaService } from "../../services/api/validacion-matricula.service";
import { ConductoresService } from "../../services/api/conductores.service";

@Injectable({ providedIn: 'root' })
export class SimulacionStore {
    private readonly notifyBus = inject(NotificationBusService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly configStore = inject(ConfiguracionTransversalStore);

    private readonly _clienteNoEncontrado = signal<{ documentoBusqueda: string; tipoDocumento: TipoDocumentoCliente } | null>(null);
    public readonly clienteNoEncontrado = this._clienteNoEncontrado.asReadonly();

    constructor() {
        // Sesión
        this.loadStateFromSession();
        effect(() => {
            this.persistStateToSession();
        });

        // Cliente
        this._initClienteLookupPipeline();

        // Vehiculo
        this._initVehículoLookupPipeline();

        // Conductores
        effect(() => {
            if (this.configStore.datosConfiguracionTransversal()) {
                this.cargarCamposConfig();
            }
        });
    }

    // Reglas de negocio para campos requeridos
    public readonly isComplete = computed(() => {
        const clienteOk = !!(
            this._stateCliente().tomador.numeroDocumento?.trim() &&
            this._stateCliente().tomador.direccion?.codigoPostal?.trim()
        );

        const vehiculoOk = !!(
            this._stateVehiculo().marcaSeleccionada &&
            this._stateVehiculo().modeloSeleccionado &&
            this._stateVehiculo().versionSeleccionada &&
            this._stateVehiculo().fechaPrimeraMatriculacion?.trim()
        )

        const seguroOk = !!(
            this._stateCliente().flujoBusqueda === FLUJO_BUSQUEDA.ENCONTRADO
            || this._stateConductores().seguroAnterior.seguroAnterior === false
            || (this._stateConductores().seguroAnterior.seguroAnterior === true
                && this._stateConductores().seguroAnterior.aniosAsegurado !== ''
                && this._stateConductores().seguroAnterior.siniestros !== null)
        )

        const confirmacionOk = !!(
            this._stateConductores().alta.confirmacion
        )

        return clienteOk && vehiculoOk && seguroOk && confirmacionOk;
    })

    //#region Sesión
    public exportSnapshot(): SimulationSnapshot {
        return {
            cliente: this._stateCliente(),
            vehiculo: this._stateVehiculo(),
            conductores: this._stateConductores(),
        };
    }

    public clearSession(): void {
        if (typeof sessionStorage !== 'undefined') {
            sessionStorage.removeItem(SIMULATION_STORAGE_KEY);
        }

        this._stateCliente.set(createInitialClienteStateData());
        this._stateVehiculo.set(createInitialVehiculoStateData(true));
        this._stateConductores.set({
            intervinientes: createInitialIntervinientesState(),
            seguroAnterior: createInitialSeguroAnteriorState(),
            alta: createInitialPersistedAltaState()
        });
    }

    /**
     * Persiste el estado actual de la simulación en el almacenamiento de sesión.
     * Los errores de almacenamiento no interrumpen el flujo de la aplicación.
     */
    private persistStateToSession(): void {
        if (typeof sessionStorage === 'undefined') return;

        try {
            const snapshot = this.exportSnapshot();
            sessionStorage.setItem(SIMULATION_STORAGE_KEY, JSON.stringify(snapshot));
        } catch (error) {
            console.error('Simulation State Persistence Error:', error);
        }
    }

    /**
     * Restaura una simulación persistida si el snapshot es compatible.
     *
     * Los datos recuperados se combinan con los valores iniciales para incorporar
     * propiedades nuevas que no existan en snapshots anteriores.
     */
    private loadStateFromSession(): void {
        if (typeof sessionStorage === 'undefined') return;

        try {
            const saved = sessionStorage.getItem(SIMULATION_STORAGE_KEY);
            if (!saved) return;

            const parsed: unknown = JSON.parse(saved);

            if (!this.isSimulationSnapshot(parsed)) {
                sessionStorage.removeItem(SIMULATION_STORAGE_KEY);
                return;
            }

            this._stateCliente.set({
                ...createInitialClienteStateData(),
                ...parsed.cliente,
                tomador: { ...createInitialClienteStateData().tomador, ...parsed.cliente.tomador }
            });

            this._stateVehiculo.set({
                ...createInitialVehiculoStateData(true),
                ...parsed.vehiculo
            });

            this._stateConductores.set({
                intervinientes:
                    parsed.conductores.intervinientes ??
                    createInitialIntervinientesState(),
                seguroAnterior:
                    parsed.conductores.seguroAnterior ??
                    createInitialSeguroAnteriorState(),
                alta:
                    parsed.conductores.alta ??
                    createInitialPersistedAltaState()
            });
        } catch (error) {
            console.error('Simulation State Restoration Error:', error);
            sessionStorage.removeItem(SIMULATION_STORAGE_KEY);
        }
    }

    private isSimulationSnapshot(
        value: unknown
    ): value is SimulationSnapshot {
        if (!value || typeof value !== 'object') return false;

        const snapshot = value as Partial<SimulationSnapshot>;

        return (
            Boolean(snapshot.cliente?.tomador) &&
            Boolean(snapshot.vehiculo) &&
            Boolean(snapshot.conductores)
        );
    }
    //#endregion Sesión

    //#region Cliente
    private readonly apiCliente = inject(ClienteApiService);

    private readonly _stateCliente = signal<ClienteStateData>(createInitialClienteStateData())
    public readonly stateCliente = this._stateCliente.asReadonly();

    private readonly _isSearchingCliente = signal<boolean>(false);
    public readonly isSearchingCliente = this._isSearchingCliente.asReadonly();

    private readonly _errorMsg = signal<string | null>(null);
    public readonly errorMsg = this._errorMsg.asReadonly();

    private readonly clienteLookupTrigger$ = new Subject<{ documentNumber: string; documentType: TipoDocumentoCliente }>();

    /** Flujo de búsqueda y documento buscado. */
    public updateDataCliente(data: Partial<Pick<ClienteStateData, 'documentoBusqueda' | 'flujoBusqueda'>>): void {
        this._stateCliente.update((current) => ({ ...current, ...data }));
    }

    /** Datos del tomador (el cliente): la misma persona que usan propietario y conductores. */
    public updateTomadorCliente(cambios: Partial<Person>): void {
        this._stateCliente.update((current) => {
            const tomador = { ...current.tomador, ...cambios };
            return { ...current, tomador: esEmpresa(tomador.documento) ? { ...tomador, pais: null } : tomador };
        });
    }

    public updateDireccionCliente(data: Partial<Direccion>): void {
        this._stateCliente.update((current) => ({
            ...current,
            tomador: { ...current.tomador, direccion: { ...(current.tomador.direccion ?? createEmptyDireccion()), ...data } }
        }));
    }

    /**
     * Valida y solicita la búsqueda de un cliente.
     *
     * @param query Documento introducido por el usuario.
     */
    public buscarCliente(query: string | undefined | null): void {
        this._errorMsg.set(null);

        const cleanQuery = query?.trim();
        if (!cleanQuery) {
            this._errorMsg.set('busqueda_cliente.errors.required');
            return;
        }

        const validatedDocument = validateSearchDocument(cleanQuery);
        if (!validatedDocument) {
            this._errorMsg.set('busqueda_cliente.errors.invalidDocument');
            return;
        }

        this._isSearchingCliente.set(true);

        const documentType = toTipoDocumentoCliente(validatedDocument.documentType);
        const documentNumber = validatedDocument.documentNumber;

        this.updateDataCliente({ documentoBusqueda: documentNumber });

        this.clienteLookupTrigger$.next({
            documentNumber,
            documentType
        });
    }

    /**
     * Limpia los datos del cliente
     */
    public resetClienteAfterFailedSearch(): void {
        this._stateCliente.set({
            ...createInitialClienteStateData(),
            flujoBusqueda: FLUJO_BUSQUEDA.NO_ENCONTRADO
        });
    }

    /**
    * Elimina los datos obtenidos en una búsqueda anterior conservando únicamente
    * el número y tipo de documento que se intentó buscar.
    *
    * @param documentoBusqueda Documento utilizado en la búsqueda fallida.
    * @param tipoDocumento Tipo de documento utilizado en la búsqueda.
    */
    public activarCompletarDatosManual(documentoBusqueda: string, tipoDocumento: TipoDocumentoCliente): void {
        const inicial = createInitialClienteStateData();
        this._stateCliente.set({
            ...inicial,
            flujoBusqueda: FLUJO_BUSQUEDA.MANUAL,
            documentoBusqueda,
            tomador: { ...inicial.tomador, documento: toDocumentType(tipoDocumento), numeroDocumento: documentoBusqueda }
        });
    }

    /**
     * Marca que el cliente no se encontro. La capa de presentacion observa
     * `clienteNoEncontrado` y decide como avisar al usuario.
     */
    private clienteNotFound(documentoBusqueda: string, tipoDocumento: TipoDocumentoCliente): void {
        this._clienteNoEncontrado.set({ documentoBusqueda, tipoDocumento });
    }

    /** Consume el aviso de cliente no encontrado una vez gestionado. */
    public consumirClienteNoEncontrado(): void {
        this._clienteNoEncontrado.set(null);
    }

    /**
     * Inicializa el pipeline de búsqueda de clientes.
     *
     * `switchMap` cancela la solicitud activa cuando se inicia una nueva búsqueda,
     * evitando que una respuesta antigua sobrescriba el estado más reciente.
     */
    private _initClienteLookupPipeline(): void {
        this.clienteLookupTrigger$
            .pipe(
                switchMap(({ documentNumber, documentType }) =>
                    this.apiCliente.buscarDatosCliente(documentNumber).pipe(
                        map((response) => ({
                            response,
                            documentNumber,
                            documentType
                        })),
                        catchError(() => {
                            this._isSearchingCliente.set(false);
                            this.clienteNotFound(documentNumber, documentType);
                            return EMPTY;
                        })
                    )
                ),
                takeUntilDestroyed(this.destroyRef)
            )
            .subscribe(({ response, documentNumber, documentType }) => {
                this._isSearchingCliente.set(false);

                const cliente = mapClienteDtoToDomain(response);

                // Flujo diferenciado para cuando número documento no corresponde a cliente
                if (!cliente) {
                    this.clienteNotFound(documentNumber, documentType);
                    return;
                }

                this.updateDataCliente({ flujoBusqueda: FLUJO_BUSQUEDA.ENCONTRADO, documentoBusqueda: documentNumber });
                this.updateTomadorCliente({
                    documento: toDocumentType(documentType),
                    numeroDocumento: documentNumber,
                    nombre: cliente.nombre,
                    primerApellido: cliente.primerApellido,
                    segundoApellido: cliente.segundoApellido,
                    razonSocial: cliente.razonSocial ?? '',
                    fechaNacimiento: cliente.fechaNacimiento,
                    direccion: { ...cliente.direccion }
                });

                this.notifyBus.emit(
                    'features.cliente.sections.busqueda_cliente.notification_messages.success_200',
                    'success',
                    3000,
                    true
                );
            });
    }
    //#endregion Cliente

    //#region Vehiculo
    private readonly apiVehiculo = inject(VehiculoCatalogoService);
    private readonly apiValidacionMatricula = inject(ValidacionMatriculaService);

    private readonly _stateVehiculo = signal<VehiculoStateData>(createInitialVehiculoStateData(true));
    public readonly stateVehiculo = this._stateVehiculo.asReadonly();

    private readonly _ui = signal<VehiculoUiState>(createInitialVehiculoUiState());
    public readonly matriculaEntrada = computed(() => this._ui().matriculaDraft ?? this._stateVehiculo().matricula ?? '');
    public readonly matriculaValidationError = computed(() => this._ui().matriculaValidationError);
    public readonly isSearchingVehiculo = computed(() => this._ui().isSearching);
    public readonly isVersionConfirmada = computed(() => this._ui().isVersionConfirmada);

    public readonly marcaYModelo = computed(() => {
        const current = this._stateVehiculo();
        if (!current?.marcaSeleccionada || !current?.modeloSeleccionado) return '';
        return `${current.marcaSeleccionada.nombre} ${current.modeloSeleccionado.nombre}`;
    });

    public readonly vehiculoCatalogoStore = inject(VehiculoCatalogoStore);

    private readonly vehiculoLookupTrigger$ = new Subject<{ metodo: 'MATRICULA' | 'BASTIDOR'; valor: string }>();

    public updateDataVehiculo(updatedFields: Partial<VehiculoStateData>): void {
        this._stateVehiculo.update((current) => ({ ...(current || {}), ...updatedFields }));
    }

    /**
     * Precarga los catálogos necesarios según el flujo actual del vehículo.
     *
     * En flujo manual recupera modelos y versiones desde los servicios de catálogo.
     * En flujos por matrícula o bastidor rehidrata las versiones que ya fueron
     * obtenidas durante la búsqueda.
     *
     * Debe llamarse al reconstruir una pantalla a partir del estado persistido.
     */
    public precargarMarcasModelosVersiones(): void {
        this.vehiculoCatalogoStore.cargarMarcas();

        const {
            marcaSeleccionada,
            modeloSeleccionado,
            versionSeleccionada,
            tipoFlujo,
            versionesDisponibles
        } = this._stateVehiculo();

        if (versionSeleccionada) {
            this.rehidratarVersionSilenciosamente(versionSeleccionada);
        }

        if (tipoFlujo === 'MANUAL') {
            if (marcaSeleccionada?.id) {
                this.vehiculoCatalogoStore.cargarModelos(marcaSeleccionada.id);
            }

            if (modeloSeleccionado?.id) {
                this.vehiculoCatalogoStore.cargarVersiones(modeloSeleccionado.id);
            }

            return;
        }

        if (
            (tipoFlujo === 'MATRICULA' || tipoFlujo === 'BASTIDOR')
            && versionesDisponibles.length > 0
        ) {
            const defaultId = this.vehiculoCatalogoStore.versionMasContratadaId() ||
                (versionSeleccionada ? String(versionSeleccionada.id) : null);

            this.vehiculoCatalogoStore.patchCatalogs({
                versionesCatalog: versionesDisponibles,
                versionMasContratadaId: defaultId
            });
        }
    }

    // copy-paste de vehiculo-selection.store
    public clearCatalogsAndSelections(level: 'TAB' | 'MODELO' | 'VERSION'): void {
        this.vehiculoCatalogoStore.clearCachesAndCatalogs(level);
        if (level === 'TAB') {
            this._ui.set(createInitialVehiculoUiState());
            this._stateVehiculo.set(createInitialVehiculoStateData(true));
        } else {
            const genericReset = {
                carroceriaSeleccionada: null,
                accesoriosSeleccionados: [],
                tipoDeclaracionAccesorios: 'NO_DECLARAR' as const,
                tieneRemolque: false,
                tipoUso: null,
                usoOtrosSelected: null,
                importeManualAccesorios: null
            };
            this._stateVehiculo.update((current) => ({
                ...current,
                ...genericReset,
                ...(level === 'MODELO' ? { versionSeleccionada: null } : {})
            }));
            this._ui.update((ui) => ({ ...ui, isVersionConfirmada: false }));
        }
    }

    //#region _ handlers 
    // copy-paste de vehiculo-selection.store
    public rehidratarVersionSilenciosamente(version: VersionVehiculo): void {
        this.updateDataVehiculo({ versionSeleccionada: version });
        this._ejecutarCargaDependenciasVersion(version);
    }

    // copy-paste de vehiculo-selection.store
    public seleccionarMarcaManual(marcaId: string): void {
        const marcaObj = this.vehiculoCatalogoStore.marcasCatalog().find((m) => m.id === marcaId) || null;
        this.clearCatalogsAndSelections('TAB');
        this.updateDataVehiculo({ marcaSeleccionada: marcaObj, tipoFlujo: 'MANUAL' });
        if (marcaId) this.vehiculoCatalogoStore.cargarModelos(marcaId);
    }

    // copy-paste de vehiculo-selection.store
    public seleccionarModeloManual(modeloId: string): void {
        const modeloObj = this.vehiculoCatalogoStore.modelosCatalog().find((m) => m.id === modeloId) || null;
        this.clearCatalogsAndSelections('MODELO');
        this.updateDataVehiculo({ modeloSeleccionado: modeloObj });
        if (modeloId) this.vehiculoCatalogoStore.cargarVersiones(modeloId);
    }

    // copy-paste de vehiculo-selection.store
    public seleccionarVersionManual(version: VersionVehiculo): void {
        this.clearCatalogsAndSelections('VERSION');
        this.updateDataVehiculo({ versionSeleccionada: version });
        this._ejecutarCargaDependenciasVersion(version);
    }

    // copy-paste de vehiculo-selection.store
    public onMatriculaChanged(valor: string): void {
        if (valor === this.matriculaEntrada()) return;
        this._ui.update((ui) => ({ ...ui, matriculaDraft: valor, matriculaValidationError: null }));
    }

    // copy-paste de vehiculo-selection.store
    private _setMatriculaValidationError(error: string, valor: string): void {
        const currentData = this._stateVehiculo();
        if (currentData.matricula || currentData.versionesDisponibles.length > 0) {
            this.clearCatalogsAndSelections('TAB');
        }
        this._ui.update((ui) => ({ ...ui, isSearching: false, matriculaDraft: valor, matriculaValidationError: error }));
    }

    // copy-paste de vehiculo-selection.store
    public buscarPorMatriculaOBastidor(metodo: 'MATRICULA' | 'BASTIDOR', valor: string): void {
        const valorFinal = valor.trim();
        if (!valorFinal) return;

        if (metodo === 'MATRICULA' && valorFinal !== this.matriculaEntrada().trim()) {
            this.onMatriculaChanged(valorFinal);
        }

        const ui = this._ui();
        const data = this._stateVehiculo();
        if (ui.cacheMetodo === metodo && ui.cacheValorBusqueda === valorFinal && data.versionesDisponibles.length > 0) {
            return;
        }

        this._ui.update((current) => ({ ...current, isSearching: true, errorMsg: null, matriculaValidationError: null }));
        this.vehiculoLookupTrigger$.next({ metodo, valor: valorFinal });
    }
    //#endregion _handlers

    //#region _ api
    // copy-paste de vehiculo-selection.store
    private _initVehículoLookupPipeline(): void {
        this.vehiculoLookupTrigger$
            .pipe(
                switchMap(({ metodo, valor }) => {
                    if (metodo === 'BASTIDOR') {
                        return this.apiVehiculo.buscarPorMatricula(metodo, valor).pipe(
                            map((apiData) => ({ apiData, valorBusqueda: valor, metodo })),
                            catchError((err) => {
                                this._procesarErrorBusqueda(err);
                                return EMPTY;
                            })
                        );
                    }

                    return this.apiValidacionMatricula.validar(valor).pipe(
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

                            if (this._stateVehiculo().matricula !== normalizada) {
                                this.updateDataVehiculo({ matricula: normalizada, tipoFlujo: 'MATRICULA' });
                            }

                            return this.apiVehiculo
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

        this.vehiculoCatalogoStore.patchCatalogs({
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

        this._stateVehiculo.set({
            tipoFlujo: metodo,
            matricula: metodo === 'MATRICULA' ? valor : null,
            bastidor: metodo === 'BASTIDOR' ? valor.toUpperCase() : null,
            marcaSeleccionada: marcaExtraida,
            modeloSeleccionado: modeloExtraido,
            versionSeleccionada: defaultId ? listadoMapeado.find((v) => String(v.id) === defaultId) || null : null,
            versionesDisponibles: listadoMapeado,
            fechaPrimeraMatriculacion: apiData.fechaPrimeraMatriculacion
                ? parseToIso(apiData.fechaPrimeraMatriculacion)
                : null,
            tipoDeclaracionAccesorios: 'NO_DECLARAR',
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

    private _ejecutarCargaDependenciasVersion(version: VersionVehiculo): void {
        this._ui.update((ui) => ({ ...ui, isVersionConfirmada: true }));

        const versionIdNum = Number(version.id);
        const tipoVehiculoNum = Number(version.tipoVehiculo);
        const codigoActividadNum = Number(version.codigoActividad);

        if (versionIdNum && codigoActividadNum) {
            this.vehiculoCatalogoStore.cargarTiposCarrozado(tipoVehiculoNum, codigoActividadNum);
        }
    }
    //#endregion _ api
    //#endregion Vehículo

    //#region Conductores
    private readonly apiConductores = inject(ConductoresService);

    private readonly _stateConductores = signal<ConductoresStateData>({
        intervinientes: createInitialIntervinientesState(),
        seguroAnterior: createInitialSeguroAnteriorState(),
        alta: createInitialPersistedAltaState(),
    });
    readonly stateConductores = this._stateConductores.asReadonly();

    readonly intervinientes = computed(() =>
        combinarIntervinientes(this._stateCliente().tomador, this._stateConductores().intervinientes)
    );
    readonly seguroAnterior = computed(() =>
        this._stateConductores().seguroAnterior
    );
    readonly alta = computed(() =>
        restoreAltaState(this._stateConductores().alta)
    );

    // Catálogos
    private readonly _paisesDropdown = signal<DropdownOption[]>([]);
    private readonly _tiposCarnetDropdown = signal<DropdownOption[]>([]);
    private readonly _maxConductores = signal<number>(3);
    private readonly _aniosAseguradoDropdown = signal<DropdownOption[]>([]);
    private readonly _numeroSiniestrosDropdown = signal<DropdownOption[]>([]);

    readonly paisesDropdown = this._paisesDropdown.asReadonly();
    readonly tiposCarnetDropdown = this._tiposCarnetDropdown.asReadonly();
    readonly maxConductores = this._maxConductores.asReadonly();
    readonly aniosAseguradoDropdown = this._aniosAseguradoDropdown.asReadonly();
    readonly numeroSiniestrosDropdown = this._numeroSiniestrosDropdown.asReadonly();

    public updateDataConductores(updated: Partial<ConductoresStateData>): void {
        this._stateConductores.update(current => ({
            ...current,
            ...updated
        }));
    }

    public actualizarIntervinientes(editados: Intervinientes) {
        const { guardado, carnetTomador } = separarIntervinientes(
            editados,
            this.intervinientes(),
            this._stateConductores().intervinientes
        );

        if (carnetTomador) this.updateTomadorCliente(carnetTomador);
        this.updateDataConductores({ intervinientes: guardado });
    }

    public actualizarSeguroAnterior(seguroAnterior: SeguroAnteriorState) {
        this.updateDataConductores({ seguroAnterior });
    }

    public actualizarAlta(updated: AltaState) {
        const alta = serializeAlta(updated);

        this.updateDataConductores({ alta });
    }

    /**
     * Carga los parámetros de conductores desde la configuración transversal.
     * Conserva valores seguros cuando la configuración está ausente o contiene
     * valores no numéricos.
     */
    public cargarCamposConfig(): void {
        const configuration = this.configStore.datosConfiguracionTransversal();
        if (!configuration) return;

        const maxConductoresField = configuration.campos.find(
            (campo) => campo.idCampo === CAMPOS_KEYS.NUMMAXCON
        );

        const tipoLicenciaField = configuration.campos.find(
            (campo) => campo.idCampo === CAMPOS_KEYS.TIPOLICE
        );

        const configuredMax = Number(maxConductoresField?.valorPorDefecto);

        this._maxConductores.set(
            Number.isInteger(configuredMax) && configuredMax > 0
                ? configuredMax
                : 3 // <- '3' en caso que no se reciba un valor por defecto
        );

        this._tiposCarnetDropdown.set(
            tipoLicenciaField
                ? mapTiposCarnet(tipoLicenciaField)
                : []
        );
    }

    //#region _ api
    public cargarAniosAsegurado(): void {
        if (this._aniosAseguradoDropdown().length > 0) return;

        this.apiConductores.obtenerAniosAsegurado().subscribe({
            next: (resp: ApiAniosAseguradoResponse[]) => {
                const aniosAseguradoList = mapToAniosAseguradoDomain(resp);
                this._aniosAseguradoDropdown.set(aniosAseguradoList);
            },
            error: () => console.error('Error al cargar años asegurado')
        })
    }

    public cargarNumeroSiniestros(): void {
        if (this._numeroSiniestrosDropdown().length > 0) return;

        this.apiConductores.obtenerNumeroSiniestros().subscribe({
            next: (resp: ApiNumeroSiniestrosResponse[]) => {
                const numeroSiniestrosList = mapToNumeroSiniestrosDomain(resp);
                this._numeroSiniestrosDropdown.set(numeroSiniestrosList);
            },
            error: () => console.error('Error al cargar número de siniestros')
        })
    }
    //#endregion _api
    //#endregion Conductores
}