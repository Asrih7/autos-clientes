import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NotificationBusService } from '@mnv-autos/shared';
import { SIMULATION_STORAGE_KEY } from '../../models/insurance-session.model';
import { ClienteApiService } from '../../services/api/cliente-api.service';
import { ConductoresService } from '../../services/api/conductores.service';
import { ValidacionMatriculaService } from '../../services/api/validacion-matricula.service';
import { VehiculoCatalogoService } from '../../services/api/vehiculo-catalogo.service';
import { createInitialClienteStateData } from '../../models/cliente-state.model';
import { ConfiguracionTransversalStore } from '../configuration-transversal.store';
import { VehiculoCatalogoStore } from '../vehiculo-catalogo.store';
import { SimulacionStore } from './simulacion.store';

describe('SimulacionStore: el tomador es el cliente', () => {
	beforeEach(() => {
		sessionStorage.clear();
		TestBed.configureTestingModule({
			providers: [
				{ provide: NotificationBusService, useValue: { emit: vi.fn() } },
				{ provide: ConfiguracionTransversalStore, useValue: { datosConfiguracionTransversal: signal(null) } },
				{ provide: ClienteApiService, useValue: {} },
				{ provide: VehiculoCatalogoService, useValue: {} },
				{ provide: ValidacionMatriculaService, useValue: {} },
				{ provide: ConductoresService, useValue: {} },
				{ provide: VehiculoCatalogoStore, useValue: { cargarMarcas: vi.fn() } }
			]
		});
	});

	afterEach(() => sessionStorage.clear());

	const store = () => TestBed.inject(SimulacionStore);

	it('una persona jurídica no tiene nacionalidad', () => {
		const s = store();
		s.updateTomadorCliente({ documento: 'nif', pais: 'ES' });
		expect(s.stateCliente().tomador.pais).toBe('ES');

		s.updateTomadorCliente({ documento: 'cif' });
		expect(s.stateCliente().tomador.pais).toBeNull();
	});

	it('el tomador no se guarda en conductores: propietario y conductor habitual son el propio tomador', () => {
		const s = store();
		s.updateTomadorCliente({ documento: 'dni', numeroDocumento: '12345678Z' });

		const { tomador, propietario, conductorHabitual } = s.intervinientes();
		expect(s.stateConductores().intervinientes).not.toHaveProperty('tomador');
		expect(propietario).toBe(tomador);
		expect(conductorHabitual).toBe(tomador);
		expect(tomador.numeroDocumento).toBe('12345678Z');
	});

	it('al editar los intervinientes, el carnet del tomador se guarda en el cliente', () => {
		const s = store();
		const vista = s.intervinientes();

		s.actualizarIntervinientes({
			...vista,
			tomador: { ...vista.tomador, tipoCarnet: 'B', fechaObtencionCarnet: '2010-01-01' }
		});

		expect(s.stateCliente().tomador).toMatchObject({ tipoCarnet: 'B', fechaObtencionCarnet: '2010-01-01' });
		expect(s.stateConductores().intervinientes).not.toHaveProperty('tomador');
	});

	it('restaura una simulación guardada con el tomador', () => {
		const inicial = createInitialClienteStateData();
		const cliente = { ...inicial, flujoBusqueda: 'ENCONTRADO', tomador: { ...inicial.tomador, nombre: 'Ana' } };
		sessionStorage.setItem(
			SIMULATION_STORAGE_KEY,
			JSON.stringify({ cliente, vehiculo: {}, conductores: { intervinientes: {}, seguroAnterior: {}, alta: {} } })
		);

		const s = store();

		expect(s.stateCliente().tomador.nombre).toBe('Ana');
		expect(s.stateCliente().flujoBusqueda).toBe('ENCONTRADO');
	});

	it('descarta una simulación guardada con la forma anterior (cliente plano, sin tomador)', () => {
		sessionStorage.setItem(
			SIMULATION_STORAGE_KEY,
			JSON.stringify({
				cliente: { flujoBusqueda: 'ENCONTRADO', nombre: 'Ana', numeroDocumento: '12345678Z' },
				vehiculo: {},
				conductores: {}
			})
		);

		const s = store();

		expect(s.stateCliente().flujoBusqueda).toBe('INICIAL');
		expect(s.stateCliente().tomador.nombre).toBeNull();
	});
});
