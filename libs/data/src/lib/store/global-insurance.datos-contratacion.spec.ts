import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { createInitialDatosContratacionState } from '../models/datos-contratacion.model';
import { FLOW_STORAGE_KEY } from '../models/insurance-session.model';
import { ConductoresStore } from './conductores.store';
import { DatosContratacionStore } from './datos-contratacion.store';
import { GlobalInsuranceStore } from './global-insurance.store';
import { PrimasYCoberturasStore } from './primas-y-coberturas.store';
import { ProduccionStore } from './produccion.store';
import { TuClienteStore } from './tu-cliente.store';
import { VehiculosSelectionStore } from './vehiculo-selection.store';

/** La slice "Datos de contratación" debe persistirse, restaurarse y limpiarse con el resto del flujo. */
describe('GlobalInsuranceStore: datos de contratación', () => {
	let datosState: ReturnType<typeof signal<ReturnType<typeof createInitialDatosContratacionState>>>;
	let datosUpdate: ReturnType<typeof vi.fn>;
	let clienteUpdate: ReturnType<typeof vi.fn>;
	let datosClear: ReturnType<typeof vi.fn>;
	let datosComplete: ReturnType<typeof signal<boolean>>;
	let primasComplete: ReturnType<typeof signal<boolean>>;

	const pageStore = (extra: Record<string, unknown> = {}) => ({
		state: signal({}),
		isComplete: signal(true),
		updateData: vi.fn(),
		clear: vi.fn(),
		...extra
	});

	beforeEach(() => {
		sessionStorage.clear();
		datosState = signal(createInitialDatosContratacionState());
		datosUpdate = vi.fn();
		clienteUpdate = vi.fn();
		datosClear = vi.fn();
		datosComplete = signal(true);
		primasComplete = signal(true);

		TestBed.configureTestingModule({
			providers: [
				{ provide: TuClienteStore, useValue: pageStore({ updateData: clienteUpdate }) },
				{ provide: VehiculosSelectionStore, useValue: pageStore() },
				{ provide: ConductoresStore, useValue: pageStore() },
				{ provide: PrimasYCoberturasStore, useValue: pageStore({ isComplete: primasComplete }) },
				{ provide: ProduccionStore, useValue: pageStore() },
				{
					provide: DatosContratacionStore,
					useValue: pageStore({
						state: datosState,
						isComplete: datosComplete,
						updateData: datosUpdate,
						clear: datosClear
					})
				}
			]
		});
	});

	it('incluye la slice en el snapshot de sessionStorage', () => {
		TestBed.inject(GlobalInsuranceStore);
		TestBed.tick();

		const saved = JSON.parse(sessionStorage.getItem(FLOW_STORAGE_KEY) ?? '{}');
		expect(saved.datosContratacion).toEqual(datosState());
	});

	it('restaura la slice guardada al arrancar', () => {
		const guardado = {
			...createInitialDatosContratacionState(),
			inicializado: true,
			beneficiarios: {
				...createInitialDatosContratacionState().beneficiarios,
				mismoBeneficiario: false
			}
		};
		sessionStorage.setItem(FLOW_STORAGE_KEY, JSON.stringify({ datosContratacion: guardado }));

		TestBed.inject(GlobalInsuranceStore);

		expect(datosUpdate).toHaveBeenCalledWith(guardado);
	});

	it('restaura el cliente guardado con el tomador', () => {
		const cliente = {
			documentoBusqueda: '12345678Z',
			flujoBusqueda: 'ENCONTRADO',
			tomador: { numeroDocumento: '12345678Z' }
		};
		sessionStorage.setItem(FLOW_STORAGE_KEY, JSON.stringify({ cliente }));

		TestBed.inject(GlobalInsuranceStore);

		expect(clienteUpdate).toHaveBeenCalledWith(cliente);
	});

	it('ignora un cliente guardado con la forma anterior (datos planos, sin tomador)', () => {
		sessionStorage.setItem(
			FLOW_STORAGE_KEY,
			JSON.stringify({ cliente: { flujoBusqueda: 'ENCONTRADO', nombre: 'Ana', numeroDocumento: '12345678Z' } })
		);

		TestBed.inject(GlobalInsuranceStore);

		expect(clienteUpdate).not.toHaveBeenCalled();
	});

	it('se limpia al terminar la compra', () => {
		const store = TestBed.inject(GlobalInsuranceStore);
		store.clearSessionAfterPurchase();
		expect(datosClear).toHaveBeenCalledOnce();
	});

	it('isDatosContratacionComplete exige los pasos anteriores y la propia pantalla', () => {
		const store = TestBed.inject(GlobalInsuranceStore);
		expect(store.isDatosContratacionComplete()).toBe(true);

		datosComplete.set(false);
		expect(store.isDatosContratacionComplete()).toBe(false);

		datosComplete.set(true);
		primasComplete.set(false);
		expect(store.isDatosContratacionComplete()).toBe(false);
	});
});
