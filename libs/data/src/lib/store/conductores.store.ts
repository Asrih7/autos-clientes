import { Injectable, signal, computed, inject, DestroyRef } from '@angular/core';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { DropdownOption, esEmpresa, createInitialIntervinientesState, Intervinientes, IntervinientesState, Person, createInitialSeguroAnteriorState, SeguroAnteriorState, AltaState, createInitialPersistedAltaState, PersistedAltaState, validatePerson } from '@mnv-autos/shared';
import { ConductoresService } from '../services/api/conductores.service';
import { ApiAniosAseguradoResponse, ApiAseguradorasResponse, ApiNumeroSiniestrosResponse } from '../dtos/seguro-anterior.dto';
import { mapToAniosAseguradoDomain, mapToAseguradorasDomain, mapToNumeroSiniestrosDomain } from '../mappers/seguro-anterior.mapper';
import { restoreAltaState, serializeAlta } from '../mappers/alta.mapper';
import { combinarIntervinientes, separarIntervinientes } from '../mappers/intervinientes.mapper';

import { CamposContratacionPersona } from '../models/datos-contratacion.model';
import { IPageStore } from '../models/page-store.interface';
import { TuClienteStore } from './tu-cliente.store';
import { ConfiguracionTransversalStore } from './configuration-transversal.store';
import { PaisesStore } from './paises.store';
import { completarTipoCarnetPorDefecto, mapTiposCarnet } from '../mappers/conductores.mapper';
import { CAMPOS_KEYS } from '../models/configuracion.model';

export interface ConductoresStateData {
  intervinientes: IntervinientesState;
  seguroAnterior: SeguroAnteriorState;
  alta: PersistedAltaState;
}

/** Posición de una persona distinta del tomador dentro de `Intervinientes` (el `id` puede venir vacío). */
export type IntervinienteSlot =
  | { rol: 'propietario' }
  | { rol: 'conductorHabitual' }
  | { rol: 'conductorOcasional'; index: number };

export interface IntervinienteContratacion {
  /** Estable entre renders; sirve para `track` y para identificar la sección en pantalla. */
  clave: string;
  slot: IntervinienteSlot;
  persona: Person;
}

@Injectable({ providedIn: 'root' })
export class ConductoresStore implements IPageStore<ConductoresStateData> {
  private readonly api = inject(ConductoresService);
  private readonly _storeCliente = inject(TuClienteStore);
  private readonly _configStore = inject(ConfiguracionTransversalStore);
  private readonly paisesStore = inject(PaisesStore);
  private readonly destroyRef = inject(DestroyRef);

  private readonly tipoLice = computed(() =>
    this._configStore.datosConfiguracionTransversal()?.campos.find(c => c.idCampo === CAMPOS_KEYS.TIPOLICE)
  );

  // Estado principal
  private readonly _state = signal<ConductoresStateData>({
    intervinientes: createInitialIntervinientesState(),
    seguroAnterior: createInitialSeguroAnteriorState(),
    alta: createInitialPersistedAltaState(),
  });

  // Estados UI
  private readonly _loadingAseguradoras = signal<boolean>(false);
  private readonly _loadingAniosAsegurado = signal<boolean>(false);
  private readonly _loadingNumeroSiniestros = signal<boolean>(false);

  // Catálogos
  private readonly _aseguradorasDropdown = signal<DropdownOption[]>([]);
  private readonly _aniosAseguradoDropdown = signal<DropdownOption[]>([]);
  private readonly _numeroSiniestrosDropdown = signal<DropdownOption[]>([]);

  //#region = Referencias expuestas =
  readonly state = this._state.asReadonly();

  readonly isComplete = computed(
    () => !!this._state()
      && this.intervinientesComplete()
      && this.seguroAnteriorComplete()
      && this.altaComplete()
  );

  //#region Intervinientes
  readonly isLoadingIntervinientes = this.paisesStore.loading;
  readonly paisesError = this.paisesStore.error;

  readonly paisesDropdown = this.paisesStore.options;
  readonly tiposCarnetDropdown = computed<DropdownOption[]>(() => {
    const tipoLice = this.tipoLice();
    return tipoLice ? mapTiposCarnet(tipoLice) : [];
  });
  readonly tipoCarnetPorDefecto = computed<string | null>(() => {
    const codigo = this.tipoLice()?.valorPorDefecto?.trim();
    return codigo && this.tiposCarnetDropdown().some(opcion => opcion.value === codigo) ? codigo : null;
  });
  readonly maxConductores = computed(() => {
    const campo = this._configStore.datosConfiguracionTransversal()?.campos.find(
      c => c.idCampo === CAMPOS_KEYS.NUMMAXCON
    );
    const maximo = Number(campo?.valorPorDefecto);
    return Number.isInteger(maximo) && maximo > 0 ? maximo : 3;
  });

  /**
   * Todos los intervinientes, incluido el tomador, que se toma del cliente (es la misma persona). Cuando el tomador
   * es propietario o conductor habitual, esa persona es el propio tomador, no una copia. Una persona jurídica nunca
   * es conductor habitual.
   */
  readonly intervinientes = computed<Intervinientes>(() =>
    combinarIntervinientes(this._storeCliente.tomador(), this._state().intervinientes)
  );

  /**
   * Personas distintas del tomador que tienen documento informado: las que se completan en
   * "Datos de contratación" (nombre, teléfono, dirección...).
   */
  readonly intervinientesContratacion = computed<IntervinienteContratacion[]>(() => {
    const { tomadorEsPropietario, tomadorEsConductorHabitual, propietario, conductorHabitual, conductoresOcasionales } =
      this.intervinientes();
    const lista: IntervinienteContratacion[] = [];

    if (!tomadorEsPropietario) {
      lista.push({ clave: 'propietario', slot: { rol: 'propietario' }, persona: propietario });
    }
    if (!tomadorEsConductorHabitual) {
      lista.push({ clave: 'conductorHabitual', slot: { rol: 'conductorHabitual' }, persona: conductorHabitual });
    }
    conductoresOcasionales.forEach((persona, index) =>
      lista.push({ clave: `conductorOcasional:${index}`, slot: { rol: 'conductorOcasional', index }, persona })
    );

    return lista.filter(({ persona }) => !!persona.numeroDocumento?.trim());
  });

  readonly intervinientesComplete = computed(() => {
    const state = this.intervinientes();

    const tomadorOk = validatePerson(state.tomador, 'tomador', state.tomadorEsConductorHabitual).valid;

    const propietarioOk = state.tomadorEsPropietario
      ? tomadorOk
      : validatePerson(state.propietario, 'propietario').valid;

    const conductorHabitualOk = state.tomadorEsConductorHabitual
      ? tomadorOk && !esEmpresa(state.tomador.documento)
      : validatePerson(state.conductorHabitual, 'conductor').valid;

    const ocasionalesOk = state.conductoresOcasionales.every(person =>
      validatePerson(person, 'conductor').valid
    );

    return (
      tomadorOk &&
      propietarioOk &&
      conductorHabitualOk &&
      ocasionalesOk
    )
  });
  //#endregion Intervinientes

  //#region Seguro anterior
  readonly isLoadingSeguroAnterior = computed(() =>
    this._loadingAseguradoras() ||
    this._loadingAniosAsegurado() ||
    this._loadingNumeroSiniestros()
  );

  readonly aseguradorasDropdown = this._aseguradorasDropdown.asReadonly();
  readonly aniosAseguradoDropdown = this._aniosAseguradoDropdown.asReadonly();
  readonly numeroSiniestrosDropdown = this._numeroSiniestrosDropdown.asReadonly();

  readonly seguroAnterior = computed(() => this._state().seguroAnterior);

  readonly seguroAnteriorComplete = computed(() => {
    const state = this.seguroAnterior();

    // Evalúa si no existe opción seleccionada
    if (state.seguroAnterior === null) {
      return false;
    }

    // Evalúa si opción seleccionada es sin seguro vigente
    if (state.seguroAnterior === false) {
      return true;
    }

    // Evalúa que exista aseguradora seleccionada
    const aseguradoraOk = state.aseguradoraId !== '';
    if (!aseguradoraOk) return false;

    // Evalúa si los dígitos de póliza son válidos
    const polizaOk = /^\d{5}$/.test(state.digitosPoliza);
    if (polizaOk) return true;

    return state.aniosAsegurado !== ''
      && state.siniestros !== null;

  });
  //#endregion Seguro anterior

  //#region Alta
  readonly alta = computed(() => restoreAltaState(this._state().alta));

  readonly altaComplete = computed(() => {
    const state = this.alta();

    return !!state.fechaInicio && state.confirmacion;
  })
  //#endregion Alta

  //#endregion = Referencias expuestas =

  constructor() {
    toObservable(this.tipoCarnetPorDefecto)
      .pipe(
        filter((codigo): codigo is string => codigo !== null),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(codigo => this.aplicarTipoCarnetPorDefecto(codigo));
  }

  //#region Métodos generales
  /** Un snapshot anterior pudo guardar el tomador aquí; ya no es de este estado, así que solo se toman los campos vigentes. */
  public updateData(updated: Partial<ConductoresStateData>): void {
    this._state.update(current => ({
      ...current,
      ...updated,
      intervinientes: updated.intervinientes ? this.soloGuardados(updated.intervinientes) : current.intervinientes
    }));
  }

  private soloGuardados(i: IntervinientesState): IntervinientesState {
    return {
      tomadorEsPropietario: i.tomadorEsPropietario,
      tomadorEsConductorHabitual: i.tomadorEsConductorHabitual,
      propietario: i.propietario,
      conductorHabitual: i.conductorHabitual,
      conductoresOcasionales: i.conductoresOcasionales
    };
  }

  public clear(): void {
    this._state.set({
      intervinientes: createInitialIntervinientesState(),
      seguroAnterior: createInitialSeguroAnteriorState(),
      alta: createInitialPersistedAltaState(),
    });
  }
  //#endregion Métodos generales

  //#region API
  public cargarPaises(): void {
    this.paisesStore.cargarPaises();
  }

  public cargarCamposConfig(): void {
    const codigo = this.tipoCarnetPorDefecto();
    if (codigo) this.aplicarTipoCarnetPorDefecto(codigo);
  }

  private aplicarTipoCarnetPorDefecto(codigo: string): void {
    const actual = this.intervinientes();
    const completados = completarTipoCarnetPorDefecto(actual, codigo);
    if (completados !== actual) this.actualizarIntervinientes(completados);
  }

  public cargarAseguradoras(): void {
    if (this._loadingAseguradoras() || this._aseguradorasDropdown().length > 0) return;

    this._loadingAseguradoras.set(true);

    this.api.obtenerAseguradoras().subscribe({
      next: (resp: ApiAseguradorasResponse[]) => {
        const aseguradorasList = mapToAseguradorasDomain(resp);

        this._aseguradorasDropdown.set(aseguradorasList);
        this._loadingAseguradoras.set(false);
      },
      error: () => this._loadingAseguradoras.set(false)
    })
  }

  public cargarAniosAsegurado(): void {
    if (this._loadingAniosAsegurado() || this._aniosAseguradoDropdown().length > 0) return;

    this._loadingAniosAsegurado.set(true);

    this.api.obtenerAniosAsegurado().subscribe({
      next: (resp: ApiAniosAseguradoResponse[]) => {
        const aniosAseguradoList = mapToAniosAseguradoDomain(resp);

        this._aniosAseguradoDropdown.set(aniosAseguradoList);
        this._loadingAniosAsegurado.set(false);
      },
      error: () => this._loadingAniosAsegurado.set(false)
    })
  }

  public cargarNumeroSiniestros(): void {
    if (this._loadingNumeroSiniestros() || this._numeroSiniestrosDropdown().length > 0) return;

    this._loadingNumeroSiniestros.set(true);

    this.api.obtenerNumeroSiniestros().subscribe({
      next: (resp: ApiNumeroSiniestrosResponse[]) => {
        const numeroSiniestrosList = mapToNumeroSiniestrosDomain(resp);

        this._numeroSiniestrosDropdown.set(numeroSiniestrosList);
        this._loadingNumeroSiniestros.set(false);
      },
      error: () => this._loadingNumeroSiniestros.set(false)
    })
  }
  //#endregion API

  //#region Setters
  /**
   * Recibe todos los intervinientes tal como los muestra la pantalla y reparte cada dato en su sitio: el carnet del
   * tomador va al cliente (su identidad no se edita aquí) y el resto se guarda, sin copiar al tomador en
   * propietario ni conductor habitual.
   */
  public actualizarIntervinientes(updated: Intervinientes) {
    const { guardado, carnetTomador } = separarIntervinientes(updated, this.intervinientes(), this._state().intervinientes);

    if (carnetTomador) this._storeCliente.updateTomador(carnetTomador);
    this.updateData({ intervinientes: guardado });
  }

  /** Actualiza los datos de contratación (nombre, teléfono, dirección...) de una persona distinta del tomador. */
  public actualizarPersonaContratacion(slot: IntervinienteSlot, cambios: Partial<CamposContratacionPersona>): void {
    const intervinientes = this._state().intervinientes;

    switch (slot.rol) {
      case 'propietario':
        this.updateData({
          intervinientes: { ...intervinientes, propietario: { ...intervinientes.propietario, ...cambios } }
        });
        return;
      case 'conductorHabitual':
        this.updateData({
          intervinientes: { ...intervinientes, conductorHabitual: { ...intervinientes.conductorHabitual, ...cambios } }
        });
        return;
      case 'conductorOcasional':
        this.updateData({
          intervinientes: {
            ...intervinientes,
            conductoresOcasionales: intervinientes.conductoresOcasionales.map((persona, index) =>
              index === slot.index ? { ...persona, ...cambios } : persona
            )
          }
        });
        return;
    }
  }

  public actualizarSeguroAnterior(seguroAnterior: SeguroAnteriorState) {
    this.updateData({ seguroAnterior });
  }

  public actualizarAlta(updated: AltaState) {
    const alta = serializeAlta(updated);

    this.updateData({ alta });
  }
  //#endregion Setters
}
