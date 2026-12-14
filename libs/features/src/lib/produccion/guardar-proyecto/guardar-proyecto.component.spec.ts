import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ConductoresStore, ConfiguracionTransversalStore, createEmptyComunicaciones, createEmptyDatosPersonales, GlobalInsuranceStore, GuardarProyectoApiService, GuardarProyectoStateData, GuardarProyectoStore, PrimasYCoberturasStore, createInitialPrimasState, TuClienteStore, VehiculosSelectionStore } from '@mnv-autos/data';
import { NotificationBusService, createInitialIntervinientesState, createInitialSeguroAnteriorState } from '@mnv-autos/shared';
import { of, Subject, throwError } from 'rxjs';
import { GuardarProyectoComponent } from './guardar-proyecto.component';
import { proveedoresDePrueba } from '../../testing/test-providers';

describe('GuardarProyectoComponent', () => {
	let component: GuardarProyectoComponent;
	let fixture: ComponentFixture<GuardarProyectoComponent>;
	let projectState: ReturnType<typeof signal<GuardarProyectoStateData | null>>;
	let updateData: ReturnType<typeof vi.fn>;
	let print: ReturnType<typeof vi.fn>;
	let guardarProyecto: ReturnType<typeof vi.fn>;
	let clearSessionAfterPurchase: ReturnType<typeof vi.fn>;
	let navigate: ReturnType<typeof vi.fn>;
	let notify: ReturnType<typeof vi.fn>;

	beforeEach(async () => {
		projectState = signal<GuardarProyectoStateData | null>({
			datosPersonales: createEmptyDatosPersonales(),
			direccion: {
				busquedaGoogle: '',
				codigoPostal: '',
				provincia: '',
				localidad: '',
				tipoVia: '',
				nombreVia: '',
				numero: ''
			},
			nombreProyecto: '',
			comunicaciones: createEmptyComunicaciones()
		});
		updateData = vi.fn();
		print = vi.fn();
		guardarProyecto = vi.fn(() => of({ identificadorCotizacion: 1, versionCotizacion: 1, numeroCotizacion: 60018053 }));
		clearSessionAfterPurchase = vi.fn();
		navigate = vi.fn(() => Promise.resolve(true));
		notify = vi.fn();

		const intervinientes = createInitialIntervinientesState();

		await TestBed.configureTestingModule({
			imports: [GuardarProyectoComponent],
			providers: [
				...proveedoresDePrueba(),
				{ provide: GuardarProyectoStore, useValue: { state: projectState, updateData } },
				{ provide: DOCUMENT, useValue: { defaultView: { print } } },
				{ provide: GuardarProyectoApiService, useValue: { guardarProyecto } },
				{
					provide: ConfiguracionTransversalStore,
					useValue: {
						datosConfiguracionTransversal: signal({
							campos: [],
							productos: { urlAyuda: '', segmento: [], productoTecnico: [] },
							identificadorEmision: '287641'
						})
					}
				},
				{ provide: PrimasYCoberturasStore, useValue: { state: signal(createInitialPrimasState()) } },
				{
					provide: TuClienteStore,
					useValue: {
						state: signal({
							documentoBusqueda: null,
							flujoBusqueda: 'INICIAL',
							nombre: null,
							primerApellido: null,
							segundoApellido: null,
							razonSocial: null,
							fechaNacimiento: null,
							tipoDocumento: null,
							numeroDocumento: null,
							nacionalidad: null,
							direccion: {
								busquedaGoogle: '',
								codigoPostal: '',
								provincia: '',
								localidad: '',
								tipoVia: '',
								nombreVia: '',
								numero: ''
							}
						})
					}
				},
				{
					provide: VehiculosSelectionStore,
					useValue: {
						state: signal({
							isVersionConfirmada: false,
							tipoUso: null,
							accesoriosSeleccionados: []
						})
					}
				},
				{
					provide: ConductoresStore,
					useValue: {
						state: signal({
							intervinientes,
							seguroAnterior: createInitialSeguroAnteriorState(),
							alta: { fechaInicio: '2026-06-03', confirmacion: true }
						})
					}
				},
				{ provide: GlobalInsuranceStore, useValue: { clearSessionAfterPurchase } },
				{ provide: NotificationBusService, useValue: { emit: notify } },
				{ provide: Router, useValue: { navigate } }
			]
		})
			.overrideComponent(GuardarProyectoComponent, { set: { imports: [], template: '' } })
			.compileComponents();

		fixture = TestBed.createComponent(GuardarProyectoComponent);
		component = fixture.componentInstance;
	});

	it('shows local validation state and does not save an empty name', () => {
		component['guardarProyecto']();

		expect(component['submitted']()).toBe(true);
		expect(updateData).not.toHaveBeenCalled();
	});

	it('normalizes a valid name, invokes the service and exposes the saved quote', () => {
		projectState.update((current) => (current ? { ...current, nombreProyecto: '  Mi proyecto  ' } : null));

		component['guardarProyecto']();

		expect(updateData).toHaveBeenCalledWith({ nombreProyecto: 'Mi proyecto' });
		expect(guardarProyecto).toHaveBeenCalledOnce();
		expect(component['savedQuote']()?.numeroCotizacion).toBe(60018053);
	});

	it('does not invoke the service when an optional communication value is invalid', () => {
		projectState.update((current) =>
			current
				? {
						...current,
						nombreProyecto: 'Mi proyecto',
						comunicaciones: { ...current.comunicaciones, correoElectronico: 'correo-invalido' }
					}
				: null
		);

		component['guardarProyecto']();

		expect(guardarProyecto).not.toHaveBeenCalled();
	});

	it('prevents duplicate requests while the save is in progress', () => {
		const pendingRequest = new Subject<{
			identificadorCotizacion: number;
			versionCotizacion: number;
			numeroCotizacion: number;
		}>();
		guardarProyecto.mockReturnValue(pendingRequest);
		projectState.update((current) => (current ? { ...current, nombreProyecto: 'Mi proyecto' } : null));

		component['guardarProyecto']();
		component['guardarProyecto']();

		expect(guardarProyecto).toHaveBeenCalledOnce();
		expect(component['isSaving']()).toBe(true);
		pendingRequest.complete();
		expect(component['isSaving']()).toBe(false);
	});

	it('shows the backend error and preserves the form', () => {
		guardarProyecto.mockReturnValue(
			throwError(
				() =>
					new HttpErrorResponse({
						status: 500,
						error: { header: { error: { message: 'Error de Sisnet' } } }
					})
			)
		);
		projectState.update((current) => (current ? { ...current, nombreProyecto: 'Mi proyecto' } : null));

		component['guardarProyecto']();

		expect(notify).toHaveBeenCalledWith('Error de Sisnet', 'error', undefined, false);
		expect(component['savedQuote']()).toBeNull();
	});

	it('opens the browser print dialog', () => {
		component['imprimir']();

		expect(print).toHaveBeenCalledOnce();
	});

	it('returns to the previous premiums and coverage step', () => {
		component['volver']();

		expect(navigate).toHaveBeenCalledWith(['/primas-y-coberturas']);
	});

	it('clears the wizard and returns to the first step for a new quote', () => {
		component['nuevoPresupuesto']();

		expect(clearSessionAfterPurchase).toHaveBeenCalledOnce();
		expect(navigate).toHaveBeenCalledWith(['/tu-cliente']);
	});
});
