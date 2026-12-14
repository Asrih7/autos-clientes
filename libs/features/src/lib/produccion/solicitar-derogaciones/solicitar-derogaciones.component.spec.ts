import { DOCUMENT } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ConductoresStore, ConfiguracionTransversalStore, createEmptyComunicaciones, createEmptyDatosPersonales, createEmptyDireccion, GlobalInsuranceStore, PrimasYCoberturasStore, createInitialPrimasState, SolicitarDerogacionApiService, SolicitarDerogacionStateData, SolicitarDerogacionStore, TuClienteStore, VehiculosSelectionStore } from '@mnv-autos/data';
import { NotificationBusService, createInitialIntervinientesState, createInitialSeguroAnteriorState } from '@mnv-autos/shared';
import { of, Subject, throwError } from 'rxjs';
import { SolicitarDerogacionesComponent } from './solicitar-derogaciones.component';
import { proveedoresDePrueba } from '../../testing/test-providers';

describe('SolicitarDerogacionesComponent', () => {
	let component: SolicitarDerogacionesComponent;
	let fixture: ComponentFixture<SolicitarDerogacionesComponent>;
	let projectState: ReturnType<typeof signal<SolicitarDerogacionStateData | null>>;
	let updateData: ReturnType<typeof vi.fn>;
	let print: ReturnType<typeof vi.fn>;
	let solicitarDerogacion: ReturnType<typeof vi.fn>;
	let clearSessionAfterPurchase: ReturnType<typeof vi.fn>;
	let navigate: ReturnType<typeof vi.fn>;
	let notify: ReturnType<typeof vi.fn>;

	beforeEach(async () => {
		projectState = signal<SolicitarDerogacionStateData | null>({
			datosPersonales: createEmptyDatosPersonales(),
			direccion: createEmptyDireccion(),
			notasDerogacion: '',
			comunicaciones: createEmptyComunicaciones()
		});
		updateData = vi.fn();
		print = vi.fn();
		solicitarDerogacion = vi.fn(() =>
			of({ identificadorCotizacion: 527121, versionCotizacion: 1, numeroCotizacion: 247301 })
		);
		clearSessionAfterPurchase = vi.fn();
		navigate = vi.fn(() => Promise.resolve(true));
		notify = vi.fn();

		const intervinientes = createInitialIntervinientesState();

		await TestBed.configureTestingModule({
			imports: [SolicitarDerogacionesComponent],
			providers: [
				...proveedoresDePrueba(),
				{ provide: SolicitarDerogacionStore, useValue: { state: projectState, updateData } },
				{ provide: DOCUMENT, useValue: { defaultView: { print } } },
				{ provide: SolicitarDerogacionApiService, useValue: { solicitarDerogacion } },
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
							direccion: createEmptyDireccion()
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
			.overrideComponent(SolicitarDerogacionesComponent, { set: { imports: [], template: '' } })
			.compileComponents();

		fixture = TestBed.createComponent(SolicitarDerogacionesComponent);
		component = fixture.componentInstance;
	});

	it('accepts empty notes, invokes the service and exposes the requested quote', () => {
		component['solicitarDerogacion']();

		expect(updateData).toHaveBeenCalledWith({ notasDerogacion: '' });
		expect(solicitarDerogacion).toHaveBeenCalledOnce();
		expect(solicitarDerogacion.mock.calls[0][0].derogacion).toEqual({ argumentacionComercial: '' });
		expect(component['requestedQuote']()?.numeroCotizacion).toBe(247301);
	});

	it('normalizes notes before sending the request', () => {
		projectState.update((current) => (current ? { ...current, notasDerogacion: '  Revisar prima  ' } : null));

		component['solicitarDerogacion']();

		expect(updateData).toHaveBeenCalledWith({ notasDerogacion: 'Revisar prima' });
		expect(solicitarDerogacion.mock.calls[0][0].derogacion).toEqual({
			argumentacionComercial: 'Revisar prima'
		});
	});

	it('does not invoke the service when an optional communication value is invalid', () => {
		projectState.update((current) =>
			current
				? {
						...current,
						comunicaciones: { ...current.comunicaciones, correoElectronico: 'correo-invalido' }
					}
				: null
		);

		component['solicitarDerogacion']();

		expect(updateData).not.toHaveBeenCalled();
		expect(solicitarDerogacion).not.toHaveBeenCalled();
	});

	it('prevents duplicate requests while the submission is in progress', () => {
		const pendingRequest = new Subject<{
			identificadorCotizacion: number;
			versionCotizacion: number;
			numeroCotizacion: number;
		}>();
		solicitarDerogacion.mockReturnValue(pendingRequest);

		component['solicitarDerogacion']();
		component['solicitarDerogacion']();

		expect(solicitarDerogacion).toHaveBeenCalledOnce();
		expect(component['isSubmitting']()).toBe(true);
		pendingRequest.complete();
		expect(component['isSubmitting']()).toBe(false);
	});

	it('shows the backend error and preserves the form', () => {
		solicitarDerogacion.mockReturnValue(
			throwError(
				() =>
					new HttpErrorResponse({
						status: 500,
						error: { header: { error: { message: 'Error de Sisnet' } } }
					})
			)
		);

		component['solicitarDerogacion']();

		expect(notify).toHaveBeenCalledWith('Error de Sisnet', 'error', undefined, false);
		expect(component['requestedQuote']()).toBeNull();
	});

	it('opens the browser print dialog', () => {
		component['imprimir']();

		expect(print).toHaveBeenCalledOnce();
	});

	it('returns to the prices grid', () => {
		component['volver']();

		expect(navigate).toHaveBeenCalledWith(['/primas-y-coberturas']);
	});

	it('clears the wizard and returns to the first step for a new quote', () => {
		component['nuevoPresupuesto']();

		expect(clearSessionAfterPurchase).toHaveBeenCalledOnce();
		expect(navigate).toHaveBeenCalledWith(['/tu-cliente']);
	});
});
