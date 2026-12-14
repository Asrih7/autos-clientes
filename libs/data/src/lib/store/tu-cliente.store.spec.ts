import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DropdownOption, NotificationBusService } from '@mnv-autos/shared';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import type { Mock } from 'vitest';
import { BuscarDatosClienteResponse } from '../dtos/cliente.dto';
import { DatosConfiguracionTransversal } from '../models/configuracion.model';
import { ClienteApiService } from '../services/api/cliente-api.service';
import { ConfiguracionTransversalStore } from './configuration-transversal.store';
import { PaisesStore } from './paises.store';
import { TuClienteStore } from './tu-cliente.store';

describe('TuClienteStore: nacionalidad del cliente', () => {
	let response: BuscarDatosClienteResponse;
	let config: ReturnType<typeof signal<DatosConfiguracionTransversal | null>>;
	let paises: ReturnType<typeof signal<DropdownOption[]>>;
	let store: TuClienteStore;

	beforeEach(() => {
		response = { clientes: [], prospectoClientes: [] };
		paises = signal<DropdownOption[]>([{ value: 'AF', label: 'AFGANISTAN' }]);
		config = signal<DatosConfiguracionTransversal | null>({
			campos: [
				{
					idCampo: 'NACIONALIDAD',
					descripcion: 'País de Nacionalidad',
					editable: false,
					obligatorio: true,
					valorPorDefecto: 'ES',
					visible: true,
					valoresPosibles: [
						{ clave: 'ES', valor: 'España' },
						{ clave: 'FR', valor: 'Francia' }
					]
				}
			],
			productos: { urlAyuda: '', segmento: [], productoTecnico: [] },
			identificadorEmision: '1'
		});
		TestBed.configureTestingModule({
			providers: [
				{ provide: ConfiguracionTransversalStore, useValue: { datosConfiguracionTransversal: config } },
				{ provide: PaisesStore, useValue: { options: paises, loading: signal(false), error: signal(false), cargarPaises: () => undefined } },
				{ provide: ClienteApiService, useValue: { buscarDatosCliente: () => of(response) } },
				{ provide: NotificationBusService, useValue: { emit: () => undefined } }
			]
		});
		store = TestBed.inject(TuClienteStore);
	});

	it('obtiene las opciones del catálogo de países', () => {
		expect(store.nationalities()).toEqual([{ value: 'AF', label: 'AFGANISTAN' }]);
		config.set(null);
		expect(store.nationalities()).toEqual([{ value: 'AF', label: 'AFGANISTAN' }]);
		paises.set([]);
		expect(store.nationalities()).toEqual([]);
	});

	it('guarda el código de la nacionalidad seleccionada para NIE', () => {
		store.updateTomador({ documento: 'nie', pais: 'AF' });
		expect(store.tomador().pais).toBe('AF');
	});

	it.each([
		['12345678Z', 'NIF', 'ES'],
		['X0000000T', 'NIE', null],
		['B12345674', 'CIF', null]
	])('inicializa %s encontrado como %s', (documento, tipo, nacionalidad) => {
		response = {
			clientes: [
				{
					clienId: 1,
					documento,
					tipoPersona: tipo === 'CIF' ? 'J' : 'F',
					nombre: 'Ana',
					apell1: 'García',
					apell2: '',
					fecNac: '01/01/1990'
				}
			],
			prospectoClientes: []
		};
		store.buscarCliente(documento);
		expect(store.state().flujoBusqueda).toBe('ENCONTRADO');
		expect(store.tomador().documento).toBe(tipo.toLowerCase());
		expect(store.tomador().pais).toBe(nacionalidad);
	});

	it.each([
		['12345678Z', 'NIF', 'ES'],
		['X0000000T', 'NIE', null],
		['B12345674', 'CIF', null]
	])('inicializa %s no encontrado como %s', (documento, tipo, nacionalidad) => {
		store.buscarCliente(documento);
		expect(store.state().flujoBusqueda).toBe('NO_ENCONTRADO_AVISO');
		store.activarCompletarDatosManual();
		expect(store.tomador().documento).toBe(tipo.toLowerCase());
		expect(store.tomador().pais).toBe(nacionalidad);
	});

	it('habilita continuar al completar manualmente el código postal de una dirección', () => {
		store.buscarCliente('12345678Z');
		store.activarCompletarDatosManual();
		store.updateTomador({ fechaNacimiento: '1990-01-01' });
		store.updateDireccion({
			busquedaGoogle: 'Calle Mayor, Madrid',
			provincia: 'Madrid',
			localidad: 'Madrid'
		});

		expect(store.isComplete()).toBe(false);
		store.updateDireccion({ codigoPostal: '28001' });
		expect(store.isComplete()).toBe(true);
		store.updateDireccion({ codigoPostal: '' });
		expect(store.isComplete()).toBe(false);
	});

	it('aplica el valor por defecto al recibir la configuración después de buscar un NIF', () => {
		config.set(null);
		store.buscarCliente('12345678Z');
		store.activarCompletarDatosManual();
		expect(store.tomador().pais).toBe('ES');
		config.set({
			campos: [
				{
					idCampo: 'NACIONALIDAD',
					descripcion: '',
					editable: false,
					obligatorio: true,
					valorPorDefecto: 'ESP',
					visible: true,
					valoresPosibles: [{ clave: 'ESP', valor: 'España' }]
				}
			],
			productos: { urlAyuda: '', segmento: [], productoTecnico: [] },
			identificadorEmision: '1'
		});
		expect(store.tomador().pais).toBe('ESP');
	});

	it('el contacto del tomador se guarda en el mismo cliente, sin tocar la identidad', () => {
		store.buscarCliente('12345678Z');
		store.activarCompletarDatosManual();
		store.updateTomador({ correoElectronico: 'ana@example.com', idioma: 'ES', tratamiento: 'SRA' });

		expect(store.tomador()).toMatchObject({
			correoElectronico: 'ana@example.com',
			idioma: 'ES',
			tratamiento: 'SRA',
			numeroDocumento: '12345678Z',
			documento: 'nif'
		});
	});

	it('ignora un snapshot anterior con los datos del cliente planos', () => {
		store.updateData({ nombre: 'Ana', flujoBusqueda: 'INICIAL' } as never);
		expect(store.state()).not.toHaveProperty('nombre');
		expect(store.tomador().nombre).toBeNull();
	});
});

describe('TuClienteStore: validación con validar-cotizar', () => {
	let store: TuClienteStore;
	let validarCotizar: Mock<(body: unknown) => Observable<unknown>>;

	beforeEach(() => {
		const config = signal<DatosConfiguracionTransversal | null>({
			campos: [],
			productos: {
				urlAyuda: '',
				segmento: [
					{ codigo: 'OCULTO', descripcion: 'Oculto', orden: 1, ocultar: true },
					{ codigo: 'SEG1', descripcion: 'Segmento 1', orden: 2, ocultar: false }
				],
				productoTecnico: []
			},
			identificadorEmision: '1'
		});
		validarCotizar = vi.fn((_body: unknown): Observable<unknown> => of({}));

		TestBed.configureTestingModule({
			providers: [
				{ provide: ConfiguracionTransversalStore, useValue: { datosConfiguracionTransversal: config } },
				{ provide: PaisesStore, useValue: { options: signal([]), loading: signal(false), error: signal(false), cargarPaises: () => undefined } },
				{ provide: ClienteApiService, useValue: { validarCotizar: (body: unknown) => validarCotizar(body) } },
				{ provide: NotificationBusService, useValue: { emit: () => undefined } }
			]
		});
		store = TestBed.inject(TuClienteStore);
		store.updateTomador({ documento: 'nif', numeroDocumento: '12345678Z', nombre: 'ANA' });
	});

	it('envía el tomador y el primer segmento visible, y emite true si no hay error', () => {
		let resultado: boolean | undefined;

		store.validarCliente().subscribe((valido) => (resultado = valido));

		const body = validarCotizar.mock.calls[0][0] as { tomador: { identificador: string }; segmentoValidacion: string };
		expect(body.tomador.identificador).toBe('12345678Z');
		expect(body.segmentoValidacion).toBe('SEG1');
		expect(resultado).toBe(true);
		expect(store.errorValidacion()).toBeNull();
	});

	it('ante un 400 emite false y guarda la descripción del backend', () => {
		validarCotizar.mockReturnValue(
			throwError(
				() =>
					new HttpErrorResponse({
						status: 400,
						error: { _message: { type: 'ERROR', description: 'Es obligatorio indicar el segmento de validacion.' } }
					})
			)
		);
		let resultado: boolean | undefined;

		store.validarCliente().subscribe((valido) => (resultado = valido));

		expect(resultado).toBe(false);
		expect(store.errorValidacion()).toBe('Es obligatorio indicar el segmento de validacion.');
	});

	it('un 400 sin descripción deja cadena vacía', () => {
		validarCotizar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 400, error: null })));
		let resultado: boolean | undefined;

		store.validarCliente().subscribe((valido) => (resultado = valido));

		expect(resultado).toBe(false);
		expect(store.errorValidacion()).toBe('');
	});

	it('otros errores (500) bloquean con cadena vacía (mensaje genérico)', () => {
		validarCotizar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500, error: null })));
		let resultado: boolean | undefined;

		store.validarCliente().subscribe((valido) => (resultado = valido));

		expect(resultado).toBe(false);
		expect(store.errorValidacion()).toBe('');
	});

	it('al volver a validar limpia el error anterior', () => {
		validarCotizar.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 400, error: null })));
		store.validarCliente().subscribe();
		expect(store.errorValidacion()).not.toBeNull();

		validarCotizar.mockReturnValue(of({}));
		store.validarCliente().subscribe();

		expect(store.errorValidacion()).toBeNull();
	});
});
