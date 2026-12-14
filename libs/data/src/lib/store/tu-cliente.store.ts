import { HttpErrorResponse } from '@angular/common/http';
import { computed, DestroyRef, inject, Injectable, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
	createEmptyDireccion,
	Direccion,
	DocumentType,
	esEmpresa,
	NACIONALIDAD_POR_DEFECTO,
	NotificationBusService,
	Person,
	requiereNacionalidad,
	TIPO_DOCUMENTO_POR_DEFECTO,
	toDocumentType,
	validateSearchDocument
} from '@mnv-autos/shared';
import { catchError, map, Observable, of } from 'rxjs';
import { mapClienteDtoToDomain } from '../mappers/cliente.mapper';
import { mapToGestionProyectoRequestBase } from '../mappers/gestion-proyecto-engine/request-base.engine';
import { ClienteStateData, createInitialClienteStateData } from '../models/cliente-state.model';
import { CAMPOS_KEYS } from '../models/configuracion.model';
import { IPageStore } from '../models/page-store.interface';
import { ClienteApiService } from '../services/api/cliente-api.service';
import { ConfiguracionTransversalStore } from './configuration-transversal.store';
import { PaisesStore } from './paises.store';

@Injectable({ providedIn: 'root' })
export class TuClienteStore implements IPageStore<ClienteStateData> {
	private readonly api = inject(ClienteApiService);
	private readonly configuracionStore = inject(ConfiguracionTransversalStore);
	private readonly paisesStore = inject(PaisesStore);
	private readonly notifyBus = inject(NotificationBusService);
	private readonly destroyRef = inject(DestroyRef);

	private readonly _state = signal<ClienteStateData>(createInitialClienteStateData());

	private readonly campoNacionalidad = computed(() =>
		this.configuracionStore.datosConfiguracionTransversal()?.campos.find(
			(campo) => campo.idCampo === CAMPOS_KEYS.NACIONALIDAD
		)
	);
	public readonly nationalities = this.paisesStore.options;
	public readonly nationalitiesLoading = this.paisesStore.loading;
	public readonly nationalitiesError = this.paisesStore.error;
	private readonly nacionalidadNif = computed(() => this.campoNacionalidad()?.valorPorDefecto?.trim() || NACIONALIDAD_POR_DEFECTO);
	public readonly state = computed(() => {
		const current = this._state();
		return current.tomador.documento === 'nif' &&
			(current.flujoBusqueda === 'ENCONTRADO' || current.flujoBusqueda === 'COMPLETAR_MANUAL')
			? { ...current, tomador: { ...current.tomador, pais: this.nacionalidadNif() } }
			: current;
	});

	/** El tomador: la misma persona que el cliente, y la que se muestra en Conductores y Datos de contratación. */
	public readonly tomador = computed(() => this.state().tomador);
	public readonly direccion = computed(() => this.tomador().direccion ?? createEmptyDireccion());

	private readonly _isSearching = signal<boolean>(false);
	public readonly isSearching = this._isSearching.asReadonly();

	private readonly _errorMsg = signal<string | null>(null);
	public readonly errorMsg = this._errorMsg.asReadonly();

	/** Error de validar-cotizar. `null` = sin error; cadena vacía = error sin descripción (mensaje genérico). */
	private readonly _errorValidacion = signal<string | null>(null);
	public readonly errorValidacion = this._errorValidacion.asReadonly();

	public readonly isComplete = computed(() => {
		const { flujoBusqueda, tomador } = this.state();
		if (flujoBusqueda === 'INICIAL' || flujoBusqueda === 'NO_ENCONTRADO_AVISO') return false;

		const empresa = esEmpresa(tomador.documento);

		const datosPersonalesOk =
			(empresa ? !!tomador.razonSocial?.trim() : !!tomador.fechaNacimiento?.trim()) &&
			!!tomador.documento &&
			!!tomador.numeroDocumento?.trim();

		const nacionalidadOk = requiereNacionalidad(tomador.documento) ? !!tomador.pais?.trim() : true;

		const direccion = tomador.direccion;
		const direccionOk =
			!!direccion?.busquedaGoogle?.trim() &&
			!!direccion.codigoPostal?.trim() &&
			!!direccion.provincia?.trim() &&
			!!direccion.localidad?.trim();

		return datosPersonalesOk && nacionalidadOk && direccionOk;
	});

	public cargarPaises(): void {
		this.paisesStore.cargarPaises();
	}

	/**
	 * Acepta cualquier objeto guardado en sesión: solo se toman los campos vigentes, así un snapshot anterior
	 * (con los datos del cliente planos) no ensucia el estado.
	 */
	public updateData(data: Partial<ClienteStateData>): void {
		this._state.update((current) => ({
			documentoBusqueda: data.documentoBusqueda !== undefined ? data.documentoBusqueda : current.documentoBusqueda,
			flujoBusqueda: data.flujoBusqueda ?? current.flujoBusqueda,
			tomador: data.tomador ? this.aplicarReglas(data.tomador) : current.tomador
		}));
	}

	/** Modifica solo los datos del tomador indicados (identidad, contacto, dirección, carnet...). */
	public updateTomador(cambios: Partial<Person>): void {
		this._state.update((current) => ({
			...current,
			tomador: this.aplicarReglas({ ...current.tomador, ...cambios })
		}));
	}

	public updateDireccion(data: Partial<Direccion>): void {
		this._state.update((current) => ({
			...current,
			tomador: { ...current.tomador, direccion: { ...(current.tomador.direccion ?? createEmptyDireccion()), ...data } }
		}));
	}

	/**
	 * Valida el cliente con validar-cotizar. Emite `false` ante cualquier error: en un 400 guarda la
	 * descripción del backend en `errorValidacion`; en el resto guarda cadena vacía (mensaje genérico).
	 */
	public validarCliente(): Observable<boolean> {
		this._errorValidacion.set(null);

		const transversal = this.configuracionStore.datosConfiguracionTransversal();
		const base = mapToGestionProyectoRequestBase(this.state(), null, null, null, transversal);

		return this.api
			.validarCotizar({
				identificadorEmision: base.identificadorEmision,
				mediador: base.mediador,
				tomador: base.tomador,
				segmentoValidacion: transversal?.productos?.segmento?.find((segmento) => !segmento.ocultar)?.codigo ?? ''
			})
			.pipe(
				map(() => true),
				catchError((error: unknown) => {
					const esBadRequest = error instanceof HttpErrorResponse && error.status === 400;
					const cuerpo = esBadRequest ? (error.error as { _message?: { description?: string } } | null) : null;
					this._errorValidacion.set(cuerpo?._message?.description ?? '');
					return of(false);
				})
			);
	}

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

		this._isSearching.set(true);

		const documento = validatedDocument.documentType;
		const docNumMapped = validatedDocument.documentNumber;

		this.updateData({ documentoBusqueda: docNumMapped });

		this.api
			.buscarDatosCliente(docNumMapped)
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: (res) => {
					this._isSearching.set(false);
					const clienteMapeado = mapClienteDtoToDomain(res);

					if (!clienteMapeado) {
						this.updateData({ flujoBusqueda: 'NO_ENCONTRADO_AVISO' });
						return;
					}

					this.notifyBus.emit(
						'features.cliente.sections.busqueda_cliente.notification_messages.success_200',
						'success',
						3000,
						true
					);

					this.updateData({ flujoBusqueda: 'ENCONTRADO' });
					this.updateTomador({
						nombre: clienteMapeado.nombre,
						primerApellido: clienteMapeado.primerApellido,
						segundoApellido: clienteMapeado.segundoApellido,
						razonSocial: clienteMapeado.razonSocial || '',
						fechaNacimiento: clienteMapeado.fechaNacimiento,
						documento,
						numeroDocumento: docNumMapped,
						pais: this.nacionalidadInicial(documento),
						direccion: { ...clienteMapeado.direccion }
					});
				},
				error: () => {
					this._isSearching.set(false);
					this.updateData({ flujoBusqueda: 'NO_ENCONTRADO_AVISO' });
				}
			});
	}

	public limpiarYBuscarDeNuevo(): void {
		this.clear();
	}

	public activarCompletarDatosManual(): void {
		const docActual = this._state().documentoBusqueda;
		const validatedDocument = docActual ? validateSearchDocument(docActual) : null;
		const documento = validatedDocument?.documentType ?? toDocumentType(TIPO_DOCUMENTO_POR_DEFECTO);

		this.updateData({ flujoBusqueda: 'COMPLETAR_MANUAL' });
		this.updateTomador({
			nombre: '',
			primerApellido: '',
			segundoApellido: '',
			fechaNacimiento: '',
			documento,
			numeroDocumento: docActual ?? '',
			pais: this.nacionalidadInicial(documento),
			direccion: createEmptyDireccion()
		});
	}

	public clear(): void {
		this._state.set(createInitialClienteStateData());
		this._isSearching.set(false);
		this._errorMsg.set(null);
	}

	/** Una persona jurídica no tiene nacionalidad. */
	private aplicarReglas(tomador: Person): Person {
		return esEmpresa(tomador.documento) ? { ...tomador, pais: null } : tomador;
	}

	private nacionalidadInicial(documento: DocumentType): string | null {
		if (documento === 'nif') return this.nacionalidadNif();
		if (esEmpresa(documento) || documento === 'nie') return null;
		return NACIONALIDAD_POR_DEFECTO;
	}
}
