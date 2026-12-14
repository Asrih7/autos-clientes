import { TestBed } from '@angular/core/testing';
import { createEmptyGuardarProyectoState, GuardarProyectoStateData } from '../models/produccion.model';
import { GuardarProyectoStore } from './guardar-proyecto.store';

describe('GuardarProyectoStore', () => {
	let store: GuardarProyectoStore;

	const initialState = (): GuardarProyectoStateData => ({
		...createEmptyGuardarProyectoState(),
		direccion: {
			busquedaGoogle: 'Calle Mayor 1, 28001 Madrid',
			codigoPostal: '28001',
			provincia: 'Madrid',
			localidad: 'Madrid',
			tipoVia: 'Calle',
			nombreVia: 'Mayor',
			numero: '1'
		}
	});

	beforeEach(() => {
		TestBed.configureTestingModule({
			providers: [GuardarProyectoStore]
		});
		store = TestBed.inject(GuardarProyectoStore);
	});

	it('initializes only once and validates the required project name', () => {
		store.initializeData(initialState());
		store.initializeData({ ...initialState(), nombreProyecto: 'No debe reemplazar' });

		expect(store.state()?.nombreProyecto).toBe('');
		expect(store.isComplete()).toBe(false);

		store.updateData({ nombreProyecto: '  Proyecto Auto  ' });

		expect(store.isComplete()).toBe(true);
	});

	it('updates nested draft sections without replacing other data', () => {
		store.initializeData(initialState());

		store.updateDatosPersonales({ nombre: 'María' });
		store.updateDireccion({ codigoPostal: '08001' });
		store.updateComunicaciones({ correoElectronico: 'cliente@correo.com' });

		expect(store.state()?.datosPersonales.nombre).toBe('María');
		expect(store.state()?.direccion.codigoPostal).toBe('08001');
		expect(store.state()?.direccion.localidad).toBe('Madrid');
		expect(store.state()?.comunicaciones.correoElectronico).toBe('cliente@correo.com');
	});

	it('clears its draft', () => {
		store.initializeData(initialState());

		store.clear();

		expect(store.state()).toBeNull();
	});
});
