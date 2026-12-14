import { Injectable, signal, computed, inject, effect, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { IPageStore } from '../models/page-store.interface';
import { DropdownOption, NotificationBusService, VehiculoStateData } from '@mnv-autos/shared';
import { PrimasYCoberturasService } from '../services/api/primas-y-coberturas.service';
import { agruparEscenarios } from '../mappers/cotizacion.mapper';
import { Escenario, GrupoEscenarios } from '../models/cotizacion.model';
import { ConductoresStateData, ConductoresStore } from './conductores.store';
import { VehiculosSelectionStore } from './vehiculo-selection.store';

import { ApiCotizacionResponse } from '../dtos/cotizacion.dto';
import { CAMPOS_KEYS, DatosConfiguracionTransversal } from '../models/configuracion.model';
import { COMPARATIVA_TAB_VALUE, PrimasStateData } from '../models/primas-y-coberturas.model';
import { ConfiguracionTransversalStore } from './configuration-transversal.store';
import { mapCampoValoresPosibles, mapGarantiaOcupantesRequest, mapGarantiaOcupantesResponse } from '../mappers/primas-y-coberturas.mapper';
import { ApiGarantiaOcupantesResponse } from '../dtos/garantia-ocupantes.dto';
import { ClienteStateData } from '../models/cliente-state.model';
import { TuClienteStore } from './tu-cliente.store';
import { mapToCotizarRequest } from '../mappers/gestion-proyecto-engine/gestion-proyecto.mapper';
import { SimulacionStore } from './simulacion/simulacion.store';
import { HttpErrorResponse } from '@angular/common/http';

@Injectable({ providedIn: 'root' })
export class PrimasYCoberturasStore implements IPageStore<PrimasStateData> {
  private readonly api = inject(PrimasYCoberturasService);
  private readonly notifyBus = inject(NotificationBusService);
  private readonly router = inject(Router);

  private readonly COTIZACION_CACHE_KEY = 'primas_cotizacion_cache';

  // Stores
  private readonly _configStore = inject(ConfiguracionTransversalStore);
  private readonly _clienteStore = inject(TuClienteStore);
  private readonly _vehiculosStore = inject(VehiculosSelectionStore);
  private readonly _conductoresStore = inject(ConductoresStore);
  private readonly _simulacionStore = inject(SimulacionStore);

  // Estado principal
  private readonly _state = signal<PrimasStateData>(this.createInitialPrimasState());

  // Estados UI
  private readonly _loadingCotizar = signal<boolean>(false);
  private readonly _loadingGarantiaOcupantes = signal<boolean>(false);

  private readonly _areDiffsCoberturas = signal<boolean>(false);
  private readonly _areDiffsFraccionamiento = signal<boolean>(false);
  private readonly _areDiffsOtrasOpciones = signal<boolean>(false);

  private readonly _modalidadesAgrupadas = signal<GrupoEscenarios[]>([]);
  private readonly _grupoSeleccionado = signal<string | null>(null);
  private readonly _periodosCobro = signal<DropdownOption[]>([]);
  private readonly _numeroPlazas = signal<DropdownOption[]>([]);
  private readonly _capitalInvalidez = signal<DropdownOption[]>([]);
  private readonly _capitalFallecimiento = signal<DropdownOption[]>([]);

  //#region = Referencias expuestas =
  readonly state = this._state.asReadonly();
  readonly isComplete = computed(() =>
    this._state().viewSelected !== null && !this.disableMainActions()
  );

  readonly loadingCotizar = this._loadingCotizar.asReadonly();
  readonly loadingGarantiaOcupantes = this._loadingGarantiaOcupantes.asReadonly();

  readonly isLoading = computed(() =>
    this._loadingCotizar() || this._loadingGarantiaOcupantes()
  )
  readonly areModalidadesLoaded = computed(() =>
    this._modalidadesAgrupadas().length > 0
  )

  readonly modalidadesAgrupadas = this._modalidadesAgrupadas.asReadonly();
  readonly periodosCobro = this._periodosCobro.asReadonly();
  readonly numeroPlazas = this._numeroPlazas.asReadonly();
  readonly capitalInvalidez = this._capitalInvalidez.asReadonly();
  readonly capitalFallecimiento = this._capitalFallecimiento.asReadonly();

  readonly grupoSeleccionado = this._grupoSeleccionado.asReadonly();
  readonly escenarioSeleccionado = computed(() => this._state().escenarioSeleccionado);
  readonly primaSeleccionada = computed(() => {
    const grupo = this._modalidadesAgrupadas().find(g => g.codigo === this._grupoSeleccionado());
    const escenario = grupo?.escenarios.find(e => e.codigo === this._state().escenarioSeleccionado);

    return !escenario?.derogacion ? (escenario?.primaTotal ?? 0) : 0;
  })
  readonly descripcionModalidad = computed(() => {
    const grupo = this._modalidadesAgrupadas().find(g => g.codigo === this._grupoSeleccionado());
    const escenario = grupo?.escenarios.find(e => e.codigo === this._state().escenarioSeleccionado);

    return escenario?.descripcion ?? '';
  })

  readonly disableMainActions = computed(() =>
    this._areDiffsCoberturas() || this._areDiffsFraccionamiento() || this._areDiffsOtrasOpciones()
  )

  readonly precotizado = computed(() => this._simulacionStore.isComplete());
  //#endregion = Referencias expuestas =

  //#region Constructor
  constructor() {
    // Completa la inicialización dependiente de configuración
    // cuando los datos transversales pasan a estar disponibles.
    effect(() => {
      const config = this._configStore.datosConfiguracionTransversal();

      if (!config) return;

      const defaults = this.createInitialPrimasState(config);

      untracked(() => {
        this.applyMissingConfigurationDefaults(defaults);
      });
    });


    effect(() => {
      if (this._modalidadesAgrupadas().length > 0) {
        // Caso sin escenario seleccionado
        if (this._state().escenarioSeleccionado === "") {
          // Selecciona el primer grupo por defecto
          this._grupoSeleccionado.set(this._modalidadesAgrupadas()[0].codigo);

          // Seleciona el primer escenario dentro del primer grupo por defecto
          this.seleccionarEscenario(this._modalidadesAgrupadas()[0].escenarios[0]);
        } else if (this._grupoSeleccionado() === null) {
          // Busca el grupo al que pertenece el escenario seleccionado
          const escenario = this._modalidadesAgrupadas()
            .flatMap(grupo => grupo.escenarios)
            .find(escenario => escenario.codigo === this._state().escenarioSeleccionado) as Escenario;

          if (escenario) {
            // Selecciona el grupo al que corresponde el escenario
            this._grupoSeleccionado.set(escenario.agrupacion.codigo);
          } else {
            // Si no encuentra el grupo, selecciona el primer grupo por defecto
            this._grupoSeleccionado.set(this._modalidadesAgrupadas()[0].codigo);
            // Seleciona el primer escenario dentro del primer grupo por defecto
            this.seleccionarEscenario(this._modalidadesAgrupadas()[0].escenarios[0]);
          }

        }
      }
    });
  }
  //#endregion Constructor

  //#region Métodos generales
  /**
   * Construye el estado inicial de primas y coberturas.
   *
   * Utiliza los valores por defecto definidos en la configuración
   * transversal cuando esta se encuentra disponible. Si la store se
   * crea antes de finalizar la carga de configuración, los campos
   * dependientes de ella se inicializan temporalmente como cadenas
   * vacías y posteriormente son completados por el efecto de
   * configuración.
   *
   * @param config Configuración transversal utilizada para obtener
   * los valores por defecto. Si no se proporciona, se toma el valor
   * actual de `ConfiguracionTransversalStore`.
   * @returns Estado inicial completo de primas y coberturas.
   */
  private createInitialPrimasState(
    config: DatosConfiguracionTransversal | null =
      this._configStore.datosConfiguracionTransversal()
  ): PrimasStateData {
    const getCampo = (campoKey: string) =>
      config?.campos.find(campo => campo.idCampo === campoKey);

    const defaultInvalidez =
      getCampo(CAMPOS_KEYS.CAPITALI)?.valorPorDefecto ?? '';

    const defaultFallecimiento =
      getCampo(CAMPOS_KEYS.CAPITALF)?.valorPorDefecto ?? '';

    const defaultPlazas =
      getCampo(CAMPOS_KEYS.NUMPLAZA)?.valorPorDefecto ?? '';

    const campoFraccionamiento =
      getCampo(CAMPOS_KEYS.PERCOBRO);

    const defaultFraccionamientoValue =
      campoFraccionamiento?.valorPorDefecto ?? '';

    const matchingOption =
      campoFraccionamiento?.valoresPosibles?.find(
        option => option.clave === defaultFraccionamientoValue
      );

    return {
      escenarioSeleccionado: '',
      datosModalidad: {
        descripcion: '',
        primaTotal: 0,
        derogacion: false,
        coberturasObligatorias: []
      },
      coberturasOpcionales: [],
      datosGarantiaAutos: {
        capitalInvalidez: defaultInvalidez,
        capitalFallecimiento: defaultFallecimiento,
        numeroPlazasAseguradas: defaultPlazas
      },
      fraccionamiento: {
        value:
          matchingOption?.clave ??
          defaultFraccionamientoValue,

        label:
          matchingOption?.valor ??
          defaultFraccionamientoValue
      },
      viewSelected: null
    };
  }

  public updateData(updated: Partial<PrimasStateData>): void {
    this._state.update(current => ({
      ...current,
      ...updated
    }));
  }

  public clear(): void {
    this._state.set(this.createInitialPrimasState());
    this._modalidadesAgrupadas.set([]);
  }

  private isNonEmpty(value: string | null | undefined): value is string {
    return typeof value === 'string' && value.trim().length > 0;
  }

  /**
   * Restaura un estado persistido de primas y coberturas.
   *
   * Los datos guardados tienen prioridad sobre el estado actual,
   * excepto cuando los campos dependientes de configuración están
   * vacíos. En esos casos se utilizan los valores por defecto
   * disponibles en la configuración transversal.
   *
   * La restauración realiza un merge explícito de los objetos
   * anidados para evitar que un estado parcial elimine propiedades
   * obligatorias.
   *
   * @param saved Estado parcial recuperado del mecanismo de
   * persistencia.
   */
  public restoreData(saved: Partial<PrimasStateData>): void {
    const defaults = this.createInitialPrimasState();

    this._state.update(current => ({
      ...defaults,
      ...current,
      ...saved,

      // Evita que valores persistidos vacíos tengan prioridad
      fraccionamiento: {
        value: this.isNonEmpty(saved.fraccionamiento?.value)
          ? saved.fraccionamiento.value
          : defaults.fraccionamiento.value,

        label: this.isNonEmpty(saved.fraccionamiento?.label)
          ? saved.fraccionamiento.label
          : defaults.fraccionamiento.label
      },

      // Evita que valores persistidos vacíos tengan prioridad
      datosGarantiaAutos: {
        capitalInvalidez:
          this.isNonEmpty(saved.datosGarantiaAutos?.capitalInvalidez)
            ? saved.datosGarantiaAutos.capitalInvalidez
            : defaults.datosGarantiaAutos.capitalInvalidez,

        capitalFallecimiento:
          this.isNonEmpty(saved.datosGarantiaAutos?.capitalFallecimiento)
            ? saved.datosGarantiaAutos.capitalFallecimiento
            : defaults.datosGarantiaAutos.capitalFallecimiento,

        numeroPlazasAseguradas:
          this.isNonEmpty(saved.datosGarantiaAutos?.numeroPlazasAseguradas)
            ? saved.datosGarantiaAutos.numeroPlazasAseguradas
            : defaults.datosGarantiaAutos.numeroPlazasAseguradas
      }
    }));
  }

  /**
   * Completa los campos dependientes de configuración que todavía
   * no tienen un valor válido.
   *
   * Este método está diseñado para resolver la carrera entre la
   * creación de la store y la carga asíncrona de la configuración
   * transversal. Conserva los valores restaurados o seleccionados
   * por el usuario y solo reemplaza cadenas vacías.
   *
   * No emite el evento `COBERTURAS_CHANGES`, ya que la aplicación de
   * defaults forma parte de la inicialización y no representa una
   * modificación realizada por el usuario.
   *
   * @param defaults Estado que contiene los valores por defecto
   * obtenidos de la configuración transversal.
   */
  private applyMissingConfigurationDefaults(
    defaults: PrimasStateData
  ): void {
    this._state.update(current => ({
      ...current,

      fraccionamiento: {
        value: this.isNonEmpty(
          current.fraccionamiento.value
        )
          ? current.fraccionamiento.value
          : defaults.fraccionamiento.value,

        label: this.isNonEmpty(
          current.fraccionamiento.label
        )
          ? current.fraccionamiento.label
          : defaults.fraccionamiento.label
      },

      datosGarantiaAutos: {
        capitalInvalidez: this.isNonEmpty(
          current.datosGarantiaAutos.capitalInvalidez
        )
          ? current.datosGarantiaAutos.capitalInvalidez
          : defaults.datosGarantiaAutos.capitalInvalidez,

        capitalFallecimiento: this.isNonEmpty(
          current.datosGarantiaAutos.capitalFallecimiento
        )
          ? current.datosGarantiaAutos.capitalFallecimiento
          : defaults.datosGarantiaAutos.capitalFallecimiento,

        numeroPlazasAseguradas: this.isNonEmpty(
          current.datosGarantiaAutos
            .numeroPlazasAseguradas
        )
          ? current.datosGarantiaAutos
            .numeroPlazasAseguradas
          : defaults.datosGarantiaAutos
            .numeroPlazasAseguradas
      }
    }));
  }
  //#endregion Métodos generales

  // Función invocada al inicio de primas-y-coberturas.component
  cargarCampos() {
    const config = this._configStore.datosConfiguracionTransversal();
    const perCobro = config?.campos.find(campo => campo.idCampo === CAMPOS_KEYS.PERCOBRO);
    const perCobroList = mapCampoValoresPosibles(perCobro);
    this._periodosCobro.set(perCobroList);

    this.obtenerGarantiaOcupantes();
  }

  //#region API
  /**
   * Ejecuta la cotización con el estado actual de producción.
   *
   * No inicia una nueva petición mientras exista otra cotización en
   * curso. Si la configuración transversal no está disponible, el
   * proceso se cancela porque no es posible construir un request
   * válido.
   *
   * Antes de consultar la API, compara el request serializado con la
   * última cotización almacenada en `sessionStorage`. Si coinciden,
   * reutiliza la respuesta en caché.
   *
   * Como resultado, actualiza las modalidades agrupadas y emite la
   * notificación correspondiente al resultado de la operación.
   */
  public cotizar(): void {
    // Evita ejecutar múltiples cotizaciones simultáneas
    // mientras una petición anterior sigue en curso.
    if (this._loadingCotizar()) return;

    this._loadingCotizar.set(true);

    const {
      config: transversal,
      cliente,
      vehiculo,
      conductores,
      primas: coberturas,
      listadoEscenarios
    } = this.obtenerDataParaCotizar();

    // Si no está disponible configuración transversal 
    // no es posible construir un request válido.
    if (transversal === null) {
      console.error("No se encontraron datos de configuración");
      this._loadingCotizar.set(false);
      return;
    }

    const request = mapToCotizarRequest({
      cliente,
      vehiculo,
      conductores,
      coberturas,
      transversal,
      listadoEscenarios,
      precotizado: this.precotizado()
    });

    const requestHash = this.generateRequestHash(request);
    const cache = this.getCotizacionCache();

    // Si el request actual coincide con el último procesado,
    // reutilizamos la respuesta almacenada para evitar una
    // nueva llamada a la API.
    if (cache && cache.requestHash === requestHash) {
      const escenarios = agruparEscenarios(cache.response);

      this._modalidadesAgrupadas.set(escenarios);
      this._loadingCotizar.set(false);
      return;
    }

    this.api.cotizar(request).subscribe({
      next: (response: ApiCotizacionResponse) => {
        // Se considera una respuesta inválida cuando no contiene
        // escenarios para procesar y mostrar al usuario.
        if (!response?.escenarios) {
          this._loadingCotizar.set(false);
          this.notifyBus.emit(
            'features.primas.notificaciones.error_cotizar',
            'error',
            undefined,
            true
          );

          return;
        }

        this.saveCotizacionCache(requestHash, response);

        const escenarios = agruparEscenarios(response);

        this._modalidadesAgrupadas.set(escenarios);
        this._loadingCotizar.set(false);

        this.notifyBus.emit(
          'features.primas.notificaciones.success_cotizar',
          'success',
          3000,
          true
        );
      },
      error: (err: HttpErrorResponse) => {
        this._loadingCotizar.set(false);

        const errMsg = err.error?._message?.description;
        if (err.status === 400 && !!errMsg) {
          this.notifyBus.emit(errMsg);
          return;
        }

        this.notifyBus.emit(
          'features.primas.notificaciones.error_cotizar',
          'error',
          undefined,
          true
        );
      }
    })
  }

  /**
   * Obtiene las opciones disponibles para la garantía de ocupantes.
   *
   * Requiere que la configuración transversal esté disponible y
   * evita ejecutar peticiones concurrentes. El vehículo utilizado
   * se obtiene de la simulación cuando el flujo es precotizado y de
   * la store de selección en el flujo convencional.
   *
   * Al completarse, actualiza las opciones de número de plazas,
   * capital de invalidez y capital de fallecimiento.
   */
  public obtenerGarantiaOcupantes(): void {
    if (this._loadingGarantiaOcupantes()) return;
    this._loadingGarantiaOcupantes.set(true);

    const request = mapGarantiaOcupantesRequest(
      this._configStore.datosConfiguracionTransversal(),
      (this.precotizado()) ? this._simulacionStore.stateVehiculo() : this._vehiculosStore.state()
    )

    this.api.obtenerGarantiaOcupantes(request).subscribe({
      next: (response: ApiGarantiaOcupantesResponse) => {
        const numPlazaList = mapGarantiaOcupantesResponse(response.numeroPlazasAseguradas);
        this._numeroPlazas.set(numPlazaList);

        const cInvalidezList = mapGarantiaOcupantesResponse(response.capitalesInvalidez);
        this._capitalInvalidez.set(cInvalidezList);

        const cFallecimientoList = mapGarantiaOcupantesResponse(response.capitalesFallecimiento);
        this._capitalFallecimiento.set(cFallecimientoList);

        this._loadingGarantiaOcupantes.set(false);
      },
      error: () => {
        this._loadingGarantiaOcupantes.set(false);
        this.notifyBus.emit(
          'features.primas.notificaciones.error_garantia_ocupantes',
          'error',
          undefined,
          true
        );
      }
    })
  }
  //#endregion API

  //#region Mutaciones de estado
  cambiarGrupoSeleccionado(grupo: string) {
    this._grupoSeleccionado.set(grupo);

    // Si selecciona lista comparativa, corta el flujo de selección automática de escenario
    if (grupo === COMPARATIVA_TAB_VALUE) return;

    // Busca el primer escenario del nuevo grupo seleccionado
    const escenario = this._modalidadesAgrupadas().find(g => g.codigo === grupo)?.escenarios[0] as Escenario;

    this.seleccionarEscenario(escenario);
  }

  irModalidad(escenario: Escenario) {
    this._grupoSeleccionado.set(escenario.agrupacion.codigo);
    this.seleccionarEscenario(escenario);
  }

  seleccionarEscenario(escenario: Escenario) {
    const datosModalidad = {
      descripcion: escenario.descripcion,
      primaTotal: escenario.franquicia || escenario.primaTotal,
      derogacion: escenario.derogacion,
      coberturasObligatorias: escenario.coberturasObligatorias.map(c => ({
        codigo: c.codigo,
        descripcion: c.descripcion
      }))
    }

    const coberturasOpcionales = escenario.coberturasOpcionales.map(c =>
      c.contratada ? {
        codigo: c.codigo,
        descripcion: c.descripcion
      } : null
    ).filter(c => c !== null) as PrimasStateData["coberturasOpcionales"];

    this.updateData({
      datosModalidad,
      coberturasOpcionales,
      escenarioSeleccionado: escenario.codigo,
      viewSelected: null
    });
  }

  actualizarCoberturas(opcionales: Escenario['coberturasOpcionales']) {
    const coberturasOpcionales = opcionales
      .map(cobertura =>
        cobertura.contratada ? {
          codigo: cobertura.codigo,
          descripcion: cobertura.descripcion
        } : null)
      .filter(c => c !== null) as PrimasStateData["coberturasOpcionales"];

    this.updateData({ coberturasOpcionales });

    this.cotizar();
  }

  aplicarFraccionado(fraccionamiento: DropdownOption) {
    this.updateData({ fraccionamiento });

    this.cotizar();
  }

  aplicarOtrasOpciones(datosGarantiaAutos: PrimasStateData["datosGarantiaAutos"]) {
    this.updateData({ datosGarantiaAutos });

    this.cotizar();
  }

  contratarModalidad() {
    this.updateData({ viewSelected: 'RESUMEN' });

    this.router.navigate(['/produccion']);
  }

  solicitarDerogacion() {
    this.updateData({ viewSelected: 'DEROGACIONES' });

    this.router.navigate(['/produccion']);
  }

  guardarProyecto() {
    this.updateData({ viewSelected: 'GUARDAR_PROYECTO' });

    this.router.navigate(['/produccion']);

  }

  diferenciasCoberturas(areDiffs: boolean) {
    this._areDiffsCoberturas.set(areDiffs);
  }

  diferenciasFraccionamiento(areDiffs: boolean) {
    this._areDiffsFraccionamiento.set(areDiffs);
  }

  diferenciasOtrasOpciones(areDiffs: boolean) {
    this._areDiffsOtrasOpciones.set(areDiffs);
  }
  //#endregion Mutaciones de estado

  //#region Getters
  /**
   * Consolida los datos requeridos para construir una cotización.
   *
   * En un flujo precotizado utiliza los datos de cliente, vehículo y
   * conductores almacenados en `SimulacionStore`. En un flujo normal
   * obtiene esa información de las stores específicas de cada paso.
   *
   * @returns Configuración, datos del asegurado y vehículo, estado
   * de coberturas y listado plano de escenarios disponibles.
   */
  private obtenerDataParaCotizar(): {
    config: DatosConfiguracionTransversal | null,
    cliente: ClienteStateData,
    vehiculo: VehiculoStateData,
    conductores: ConductoresStateData,
    primas: PrimasStateData,
    listadoEscenarios: Escenario[]
  } {
    const dataConfig = this._configStore.datosConfiguracionTransversal();
    const dataCliente = this.precotizado() ? this._simulacionStore.stateCliente() : this._clienteStore.state();
    const dataVehiculo = this.precotizado() ? this._simulacionStore.stateVehiculo() : this._vehiculosStore.state();
    const dataConductores = this.precotizado() ? this._simulacionStore.stateConductores() : this._conductoresStore.state();
    const listadoEscenarios = this._modalidadesAgrupadas().flatMap(grupo => grupo.escenarios);

    return {
      config: dataConfig,
      cliente: dataCliente,
      vehiculo: dataVehiculo,
      conductores: dataConductores,
      primas: this._state(),
      listadoEscenarios
    }
  }
  //#endregion Getters

  //#region Caché
  /**
   * Serializa un request para utilizarlo como clave de comparación.
   *
   * @param request Request completo de cotización.
   * @returns Representación serializada del request.
   */
  private generateRequestHash(request: unknown): string {
    return JSON.stringify(request);
  }

  /**
   * Guarda en caché la respuesta asociada a un request de cotización.
   *
   * @param requestHash Identificador generado a partir del request.
   * @param response Respuesta devuelta por el servicio de cotización.
   */
  private saveCotizacionCache(
    requestHash: string,
    response: ApiCotizacionResponse
  ): void {

    sessionStorage.setItem(
      this.COTIZACION_CACHE_KEY,
      JSON.stringify({
        requestHash,
        response
      })
    );
  }

  /**
   * Recupera la última cotización almacenada en caché.
   *
   * @returns Información de caché o null cuando no existe
   * información almacenada o el contenido es inválido.
   */
  private getCotizacionCache(): {
    requestHash: string;
    response: ApiCotizacionResponse;
  } | null {
    const raw = sessionStorage.getItem(
      this.COTIZACION_CACHE_KEY
    );

    if (!raw) return null;

    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }
  //#endregion Caché
}
