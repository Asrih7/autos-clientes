import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DropdownOption, Person, createEmptyPerson } from '@mnv-autos/shared';
import { createInitialClienteStateData } from '../models/cliente-state.model';
import { DatosConfiguracionTransversal } from '../models/configuracion.model';

import { ConductoresService } from '../services/api/conductores.service';
import { ConductoresStore } from './conductores.store';
import { ConfiguracionTransversalStore } from './configuration-transversal.store';
import { PaisesStore } from './paises.store';
import { TuClienteStore } from './tu-cliente.store';

const configuracion = (valorPorDefecto: string): DatosConfiguracionTransversal => ({
	campos: [
		{
			idCampo: 'TIPOLICE',
			descripcion: 'Tipo de carnet',
			editable: true,
			obligatorio: true,
			valorPorDefecto,
			visible: true,
			valoresPosibles: [
				{ clave: 'A', valor: 'Clase A' },
				{ clave: 'B', valor: 'Clase B' }
			]
		},
		{
			idCampo: 'NUMMAXCON',
			descripcion: 'Máximo de conductores',
			editable: false,
			obligatorio: false,
			valorPorDefecto: '2',
			visible: true
		}
	],
	productos: { urlAyuda: '', segmento: [], productoTecnico: [] },
	identificadorEmision: '1'
});

describe('ConductoresStore', () => {
	let config: ReturnType<typeof signal<DatosConfiguracionTransversal | null>>;
	let cliente: ReturnType<typeof signal<ReturnType<typeof createInitialClienteStateData>>>;

	/** Un cliente de verdad: el tomador es suyo y se modifica a través de él. */
	const clienteFalso = () => ({
		tomador: computed(() => cliente().tomador),
		updateTomador: (cambios: Partial<Person>) =>
			cliente.update((actual) => ({ ...actual, tomador: { ...actual.tomador, ...cambios } }))
	});

	const tomadorIdentificado = () =>
		cliente.update((actual) => ({
			...actual,
			tomador: {
				...actual.tomador,
				documento: 'dni',
				numeroDocumento: '12345678Z',
				pais: 'ES',
				fechaNacimiento: '1990-01-01'
			}
		}));

	beforeEach(() => {
		config = signal<DatosConfiguracionTransversal | null>(null);
		cliente = signal(createInitialClienteStateData());
		TestBed.configureTestingModule({
			providers: [
				ConductoresStore,
				{ provide: ConfiguracionTransversalStore, useValue: { datosConfiguracionTransversal: config } },
				{ provide: TuClienteStore, useValue: clienteFalso() },
				{
					provide: PaisesStore,
					useValue: {
						options: signal<DropdownOption[]>([]),
						loading: signal(false),
						error: signal(false),
						cargarPaises: vi.fn()
					}
				},
				{ provide: ConductoresService, useValue: {} }
			]
		});
	});

	describe('tipo de carnet por defecto', () => {
		it('aplica el código configurado al tomador conductor y al conductor habitual', () => {
			config.set(configuracion('B'));
			const store = TestBed.inject(ConductoresStore);
			store.cargarCamposConfig();

			expect(store.tiposCarnetDropdown()).toContainEqual({ value: 'B', label: 'Clase B' });
			expect(store.tipoCarnetPorDefecto()).toBe('B');
			expect(store.maxConductores()).toBe(2);
			// El carnet del tomador es del cliente; el conductor habitual es el propio tomador.
			expect(cliente().tomador.tipoCarnet).toBe('B');
			expect(store.intervinientes().conductorHabitual.tipoCarnet).toBe('B');
		});

		it('aplica una configuración tardía y respeta las selecciones existentes', () => {
			const store = TestBed.inject(ConductoresStore);
			const inicial = store.state().intervinientes;
			store.updateData({
				intervinientes: {
					...inicial,
					tomadorEsConductorHabitual: false,
					conductoresOcasionales: [{ ...createEmptyPerson(''), tipoCarnet: 'A' }, createEmptyPerson('')]
				}
			});
			store.cargarCamposConfig();
			expect(store.tipoCarnetPorDefecto()).toBeNull();

			config.set(configuracion('B'));
			TestBed.flushEffects();

			const intervinientes = store.intervinientes();
			expect(intervinientes.tomador.tipoCarnet).toBeNull();
			expect(intervinientes.conductorHabitual.tipoCarnet).toBe('B');
			expect(intervinientes.conductoresOcasionales.map((persona) => persona.tipoCarnet)).toEqual(['A', 'B']);
		});

		it('deja el carnet sin seleccionar si el código configurado no figura en las opciones', () => {
			config.set(configuracion('Z'));
			const store = TestBed.inject(ConductoresStore);
			store.cargarCamposConfig();

			expect(store.tipoCarnetPorDefecto()).toBeNull();
			expect(store.intervinientes().tomador.tipoCarnet).toBeNull();
		});
	});

	describe('el tomador es el cliente', () => {
		it('no guarda al tomador: lo toma del cliente, y lo que cambia el cliente se ve al momento', () => {
			const store = TestBed.inject(ConductoresStore);
			expect(store.state().intervinientes).not.toHaveProperty('tomador');

			tomadorIdentificado();
			expect(store.intervinientes().tomador.numeroDocumento).toBe('12345678Z');

			cliente.update((actual) => ({ ...actual, tomador: { ...actual.tomador, numeroDocumento: '87654321X' } }));
			expect(store.intervinientes().tomador.numeroDocumento).toBe('87654321X');
		});

		it('si el tomador es propietario o conductor habitual, esa persona es el propio tomador y no una copia', () => {
			const store = TestBed.inject(ConductoresStore);
			tomadorIdentificado();

			const { tomador, propietario, conductorHabitual } = store.intervinientes();
			expect(propietario).toBe(tomador);
			expect(conductorHabitual).toBe(tomador);

			cliente.update((actual) => ({ ...actual, tomador: { ...actual.tomador, numeroDocumento: '87654321X' } }));
			expect(store.intervinientes().propietario.numeroDocumento).toBe('87654321X');
			expect(store.intervinientes().conductorHabitual.numeroDocumento).toBe('87654321X');
		});

		it('si el tomador no lo es, propietario y conductor habitual son las personas guardadas', () => {
			const store = TestBed.inject(ConductoresStore);
			const guardado = store.state().intervinientes;
			const otra = { ...createEmptyPerson(''), numeroDocumento: '47825136K' };
			store.updateData({
				intervinientes: {
					...guardado,
					tomadorEsPropietario: false,
					tomadorEsConductorHabitual: false,
					propietario: otra
				}
			});

			expect(store.intervinientes().propietario).toBe(otra);
			expect(store.intervinientes().conductorHabitual).not.toBe(store.intervinientes().tomador);
		});

		it('una persona jurídica nunca es conductor habitual, pero se recuerda lo elegido', () => {
			const store = TestBed.inject(ConductoresStore);
			cliente.update((actual) => ({ ...actual, tomador: { ...actual.tomador, documento: 'cif' } }));
			expect(store.intervinientes().tomadorEsConductorHabitual).toBe(false);

			cliente.update((actual) => ({ ...actual, tomador: { ...actual.tomador, documento: 'dni' } }));
			expect(store.intervinientes().tomadorEsConductorHabitual).toBe(true);
		});

		it('al editar los intervinientes, el carnet del tomador va al cliente y no se copia a los demás', () => {
			const store = TestBed.inject(ConductoresStore);
			tomadorIdentificado();
			const vista = store.intervinientes();

			store.actualizarIntervinientes({
				...vista,
				tomador: { ...vista.tomador, tipoCarnet: 'A', fechaObtencionCarnet: '2010-01-01' }
			});

			expect(cliente().tomador).toMatchObject({ tipoCarnet: 'A', fechaObtencionCarnet: '2010-01-01' });
			expect(store.state().intervinientes).not.toHaveProperty('tomador');
			expect(store.intervinientes().conductorHabitual.tipoCarnet).toBe('A');
			// lo guardado de propietario y conductor habitual sigue siendo lo que había
			expect(store.state().intervinientes.propietario.tipoCarnet).toBeNull();
		});

		it('está completo con el tomador identificado, el carnet y el resto de pasos', () => {
			config.set(configuracion('B'));
			tomadorIdentificado();
			const store = TestBed.inject(ConductoresStore);
			store.cargarCamposConfig();
			const vista = store.intervinientes();
			store.actualizarIntervinientes({ ...vista, tomador: { ...vista.tomador, fechaObtencionCarnet: '2010-01-01' } });
			store.updateData({
				seguroAnterior: { ...store.state().seguroAnterior, seguroAnterior: false },
				alta: { ...store.state().alta, confirmacion: true }
			});

			expect(store.isComplete()).toBe(true);
		});

		it('un snapshot anterior con el tomador guardado aquí no ensucia el estado', () => {
			const store = TestBed.inject(ConductoresStore);
			store.updateData({
				intervinientes: { ...store.state().intervinientes, tomador: createEmptyPerson('') } as never
			});
			expect(store.state().intervinientes).not.toHaveProperty('tomador');
		});
	});

	describe('datos de contratación de propietario y conductores', () => {
		const personaConDocumento = (numeroDocumento: string) => ({ ...createEmptyPerson(''), numeroDocumento });
		const prepararStore = () => {
			const store = TestBed.inject(ConductoresStore);
			const inicial = store.state().intervinientes;
			store.updateData({
				intervinientes: {
					...inicial,
					tomadorEsPropietario: false,
					tomadorEsConductorHabitual: true,
					propietario: personaConDocumento('47825136K'),
					conductoresOcasionales: [personaConDocumento('70123456Z'), createEmptyPerson('')]
				}
			});
			return store;
		};

		it('lista solo las personas distintas del tomador que tienen documento informado', () => {
			const store = prepararStore();
			expect(store.intervinientesContratacion().map((i) => i.clave)).toEqual(['propietario', 'conductorOcasional:0']);
		});

		it('descarta a la persona cuando pasa a ser el propio tomador', () => {
			const store = prepararStore();
			store.updateData({ intervinientes: { ...store.state().intervinientes, tomadorEsPropietario: true } });
			expect(store.intervinientesContratacion().map((i) => i.clave)).toEqual(['conductorOcasional:0']);
		});

		it('actualiza los datos de contratación de la persona indicada sin tocar las demás', () => {
			const store = prepararStore();
			store.actualizarPersonaContratacion({ rol: 'conductorOcasional', index: 0 }, { nombre: 'Ana' });
			store.actualizarPersonaContratacion({ rol: 'propietario' }, { nombre: 'Luis', tratamiento: 'SR' });

			const { propietario, conductoresOcasionales } = store.state().intervinientes;
			expect(propietario).toMatchObject({ numeroDocumento: '47825136K', nombre: 'Luis', tratamiento: 'SR' });
			expect(conductoresOcasionales[0]).toMatchObject({ numeroDocumento: '70123456Z', nombre: 'Ana' });
			expect(conductoresOcasionales[1].nombre).toBeUndefined();
		});

		it('los datos de contratación sobreviven a cambios en el cliente y en el carnet', () => {
			const store = prepararStore();
			store.actualizarPersonaContratacion({ rol: 'propietario' }, { nombre: 'Luis' });

			tomadorIdentificado();
			const vista = store.intervinientes();
			store.actualizarIntervinientes({ ...vista, tomador: { ...vista.tomador, tipoCarnet: 'A' } });

			expect(store.intervinientes().propietario.nombre).toBe('Luis');
		});
	});
});
