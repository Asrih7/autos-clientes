import { TestBed } from '@angular/core/testing';
import { createEmptySolicitarDerogacionState, SolicitarDerogacionStateData } from '../models/produccion.model';
import { SolicitarDerogacionStore } from './solicitar-derogacion.store';

describe('SolicitarDerogacionStore', () => {
	let store: SolicitarDerogacionStore;

	const initialState = (): SolicitarDerogacionStateData => ({
		...createEmptySolicitarDerogacionState(),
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
			providers: [SolicitarDerogacionStore]
		});
		store = TestBed.inject(SolicitarDerogacionStore);
	});

	it('is complete once its optional draft has been initialized', () => {
		expect(store.isComplete()).toBe(false);

		store.initializeData(initialState());
		store.initializeData({ ...initialState(), notasDerogacion: 'No debe reemplazar' });

		expect(store.isComplete()).toBe(true);
		expect(store.state()?.notasDerogacion).toBe('');
	});

	it('updates nested sections and derogation notes independently', () => {
		store.initializeData(initialState());

		store.updateData({ notasDerogacion: 'Revisar prima' });
		store.updateDatosPersonales({ nombre: 'María' });
		store.updateDireccion({ codigoPostal: '08001' });
		store.updateComunicaciones({ telefono: '600123123' });

		expect(store.state()?.notasDerogacion).toBe('Revisar prima');
		expect(store.state()?.datosPersonales.nombre).toBe('María');
		expect(store.state()?.direccion.codigoPostal).toBe('08001');
		expect(store.state()?.comunicaciones.telefono).toBe('600123123');
	});

	it('clears its draft', () => {
		store.initializeData(initialState());

		store.clear();

		expect(store.state()).toBeNull();
		expect(store.isComplete()).toBe(false);
	});
});
