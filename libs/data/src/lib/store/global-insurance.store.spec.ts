import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
	createEmptyGuardarProyectoState,
	createEmptyProduccionState,
	createEmptySolicitarDerogacionState
} from '../models/produccion.model';
import { ConductoresStore } from './conductores.store';
import { ConfiguracionTransversalStore } from './configuration-transversal.store';
import { DatosContratacionStore } from './datos-contratacion.store';
import { GlobalInsuranceStore } from './global-insurance.store';
import { GuardarProyectoStore } from './guardar-proyecto.store';
import { PrimasYCoberturasStore } from './primas-y-coberturas.store';
import { ProduccionStore } from './produccion.store';
import { SolicitarDerogacionStore } from './solicitar-derogacion.store';
import { TuClienteStore } from './tu-cliente.store';
import { VehiculosSelectionStore } from './vehiculo-selection.store';

const STORAGE_KEY = 'mnv_autos_insurance_wizard_state';

describe('GlobalInsuranceStore production drafts', () => {
	let store: GlobalInsuranceStore;
	let guardarProyectoState: ReturnType<typeof signal<ReturnType<typeof createEmptyGuardarProyectoState> | null>>;
	let solicitarDerogacionState: ReturnType<
		typeof signal<ReturnType<typeof createEmptySolicitarDerogacionState> | null>
	>;
	let guardarProyectoUpdate: ReturnType<typeof vi.fn>;
	let solicitarDerogacionUpdate: ReturnType<typeof vi.fn>;
	let guardarProyectoComplete: ReturnType<typeof signal<boolean>>;
	let solicitarDerogacionComplete: ReturnType<typeof signal<boolean>>;
	let guardarProyectoClear: ReturnType<typeof vi.fn>;
	let solicitarDerogacionClear: ReturnType<typeof vi.fn>;
	let clienteClear: ReturnType<typeof vi.fn>;
	let vehiculoClear: ReturnType<typeof vi.fn>;
	let conductoresClear: ReturnType<typeof vi.fn>;
	let primasClear: ReturnType<typeof vi.fn>;
	let produccionClear: ReturnType<typeof vi.fn>;
	let restartConfiguration: ReturnType<typeof vi.fn>;
	let produccionComplete: ReturnType<typeof signal<boolean>>;

	beforeEach(() => {
		sessionStorage.clear();
		guardarProyectoState = signal(null);
		solicitarDerogacionState = signal(null);
		guardarProyectoComplete = signal(true);
		solicitarDerogacionComplete = signal(true);
		guardarProyectoUpdate = vi.fn((updated) =>
			guardarProyectoState.update((current) => ({ ...(current ?? createEmptyGuardarProyectoState()), ...updated }))
		);
		solicitarDerogacionUpdate = vi.fn((updated) =>
			solicitarDerogacionState.update((current) => ({
				...(current ?? createEmptySolicitarDerogacionState()),
				...updated
			}))
		);
		guardarProyectoClear = vi.fn(() => guardarProyectoState.set(null));
		solicitarDerogacionClear = vi.fn(() => solicitarDerogacionState.set(null));
		clienteClear = vi.fn();
		vehiculoClear = vi.fn();
		conductoresClear = vi.fn();
		primasClear = vi.fn();
		produccionClear = vi.fn();
		restartConfiguration = vi.fn();
		produccionComplete = signal(true);

		TestBed.configureTestingModule({
			providers: [
				GlobalInsuranceStore,
				{
					provide: TuClienteStore,
					useValue: {
						state: signal({}),
						isComplete: guardarProyectoComplete,
						updateData: vi.fn(),
						clear: clienteClear
					}
				},
				{
					provide: VehiculosSelectionStore,
					useValue: {
						state: signal({}),
						isComplete: solicitarDerogacionComplete,
						updateData: vi.fn(),
						clear: vehiculoClear
					}
				},
				{
					provide: ConductoresStore,
					useValue: {
						state: signal({}),
						isComplete: signal(true),
						updateData: vi.fn(),
						clear: conductoresClear
					}
				},
				{
					provide: DatosContratacionStore,
					useValue: {
						state: signal(null),
						isComplete: signal(false),
						updateData: vi.fn(),
						clear: vi.fn()
					}
				},
				{
					provide: PrimasYCoberturasStore,
					useValue: {
						state: signal(null),
						isComplete: signal(true),
						updateData: vi.fn(),
						clear: primasClear
					}
				},
				{
					provide: GuardarProyectoStore,
					useValue: {
						state: guardarProyectoState.asReadonly(),
						isComplete: signal(true),
						updateData: guardarProyectoUpdate,
						clear: guardarProyectoClear
					}
				},
				{
					provide: ProduccionStore,
					useValue: {
						state: signal({ viewSelection: 'GUARDAR_PROYECTO' }),
						isComplete: produccionComplete,
						updateData: vi.fn(),
						clear: produccionClear
					}
				},
				{
					provide: ConfiguracionTransversalStore,
					useValue: { restart: restartConfiguration }
				},
				{
					provide: SolicitarDerogacionStore,
					useValue: {
						state: solicitarDerogacionState.asReadonly(),
						isComplete: signal(true),
						updateData: solicitarDerogacionUpdate,
						clear: solicitarDerogacionClear
					}
				}
			]
		});
	});

	afterEach(() => {
		sessionStorage.clear();
	});

	it('migrates the legacy production draft into both independent stores', () => {
		const legacyState = createEmptyProduccionState();
		legacyState.nombreProyecto = 'Proyecto anterior';
		legacyState.notasDerogacion = 'Notas anteriores';
		legacyState.direccion.codigoPostal = '28001';
		sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ produccion: legacyState }));

		store = TestBed.inject(GlobalInsuranceStore);

		expect(guardarProyectoUpdate).toHaveBeenCalledWith(
			expect.objectContaining({ nombreProyecto: 'Proyecto anterior', direccion: legacyState.direccion })
		);
		expect(guardarProyectoUpdate.mock.calls[0][0]).not.toHaveProperty('notasDerogacion');
		expect(solicitarDerogacionUpdate).toHaveBeenCalledWith(
			expect.objectContaining({ notasDerogacion: 'Notas anteriores', direccion: legacyState.direccion })
		);
		expect(solicitarDerogacionUpdate.mock.calls[0][0]).not.toHaveProperty('nombreProyecto');
		expect(store).toBeTruthy();
	});

	it('persists the two production drafts under separate keys', () => {
		store = TestBed.inject(GlobalInsuranceStore);
		guardarProyectoState.set({ ...createEmptyGuardarProyectoState(), nombreProyecto: 'Proyecto nuevo' });
		solicitarDerogacionState.set({
			...createEmptySolicitarDerogacionState(),
			notasDerogacion: 'Revisar condiciones'
		});

		TestBed.flushEffects();

		const persisted = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}');
		expect(persisted.guardarProyecto.nombreProyecto).toBe('Proyecto nuevo');
		expect(persisted.solicitarDerogacion.notasDerogacion).toBe('Revisar condiciones');
		expect(persisted.produccion.viewSelection).toBe('GUARDAR_PROYECTO');
	});

	it('restores each production draft independently from the new session schema', () => {
		sessionStorage.setItem(
			STORAGE_KEY,
			JSON.stringify({
				guardarProyecto: { nombreProyecto: 'Proyecto independiente' },
				solicitarDerogacion: { notasDerogacion: 'Derogación independiente' }
			})
		);

		store = TestBed.inject(GlobalInsuranceStore);

		expect(guardarProyectoUpdate).toHaveBeenCalledWith({ nombreProyecto: 'Proyecto independiente' });
		expect(solicitarDerogacionUpdate).toHaveBeenCalledWith({ notasDerogacion: 'Derogación independiente' });
	});

	it('keeps final flow completion linked to the active production flow', () => {
		produccionComplete.set(false);
		store = TestBed.inject(GlobalInsuranceStore);

		expect(store.isFinalFlowComplete()).toBe(false);

		produccionComplete.set(true);

		expect(store.isFinalFlowComplete()).toBe(true);
	});

	it('clears every store when a new quote starts', () => {
		store = TestBed.inject(GlobalInsuranceStore);

		store.clearSessionAfterPurchase();

		expect(clienteClear).toHaveBeenCalledOnce();
		expect(vehiculoClear).toHaveBeenCalledOnce();
		expect(conductoresClear).toHaveBeenCalledOnce();
		expect(primasClear).toHaveBeenCalledOnce();
		expect(produccionClear).toHaveBeenCalledOnce();
		expect(guardarProyectoClear).toHaveBeenCalledOnce();
		expect(solicitarDerogacionClear).toHaveBeenCalledOnce();
		expect(restartConfiguration).toHaveBeenCalledOnce();
	});
});
