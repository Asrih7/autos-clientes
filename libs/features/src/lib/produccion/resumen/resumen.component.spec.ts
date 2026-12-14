import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { InsuranceFlowService } from '@mnv-autos/core';
import {
	ConfiguracionTransversalStore,
	ConfirmacionContratacionStore,
	DatosContratacionStore,
	EmisionContratarStore,
	GlobalInsuranceStore,
	PaisesStore
} from '@mnv-autos/data';
import { proveedoresDePrueba } from '../../testing/test-providers';
import { ResumenComponent } from './resumen.component';

describe('ResumenComponent: medios de pago', () => {
	let component: ResumenComponent;
	let fixture: ComponentFixture<ResumenComponent>;
	let procesarContratacion: ReturnType<typeof vi.fn>;

	beforeEach(async () => {
		procesarContratacion = vi.fn();
		await TestBed.configureTestingModule({
			imports: [ResumenComponent],
			providers: [
				...proveedoresDePrueba(),
				{ provide: Router, useValue: { navigate: vi.fn() } },
				{ provide: InsuranceFlowService, useValue: {} },
				{ provide: GlobalInsuranceStore, useValue: { clearSessionAfterPurchase: vi.fn() } },
				{ provide: PaisesStore, useValue: { options: signal([]) } },
				{ provide: ConfiguracionTransversalStore, useValue: { datosConfiguracionTransversal: () => ({}), clear: vi.fn() } },
				{ provide: DatosContratacionStore, useValue: { state: signal(null) } },
				{
					provide: EmisionContratarStore,
					useValue: {
						state: signal({ identificadorCotizacion: null, isSubmitting: false, errorMsg: null }),
						procesarContratacion,
						clear: vi.fn()
					}
				}
			]
		})
			.overrideComponent(ResumenComponent, { set: { template: '' } })
			.compileComponents();

		fixture = TestBed.createComponent(ResumenComponent);
		component = fixture.componentInstance;
	});

	it('ofrece las opciones correctas y comienza con domiciliación', () => {
		expect(component['opcionesResto'].map(({ codigo }) => codigo)).toEqual(['DOMICILIACION', 'TARJETA']);
		expect(component['opcionesPrimerPago'].map(({ codigo }) => codigo)).toEqual(['TARJETA', 'BIZUM', 'OTROS']);
		expect(component['restoDomiciliado']()).toBe(true);
		expect(component['resumenForm'].controls.metodoPrimerPago.disabled).toBe(true);
		expect(component['mostrarAvisoPago']()).toBe(false);
	});

	it('muestra el primer pago sin preselección y el aviso solo para tarjeta o Bizum', () => {
		const { primerPagoDiferente, metodoPrimerPago } = component['resumenForm'].controls;
		primerPagoDiferente.setValue(true);
		expect(metodoPrimerPago.enabled).toBe(true);
		expect(metodoPrimerPago.value).toBe('');
		expect(component['mostrarAvisoPago']()).toBe(false);

		metodoPrimerPago.setValue('TARJETA');
		expect(component['mostrarAvisoPago']()).toBe(true);
		metodoPrimerPago.setValue('BIZUM');
		expect(component['mostrarAvisoPago']()).toBe(true);
		metodoPrimerPago.setValue('OTROS');
		expect(component['mostrarAvisoPago']()).toBe(false);

		primerPagoDiferente.setValue(false);
		expect(metodoPrimerPago.value).toBe('');
		expect(metodoPrimerPago.disabled).toBe(true);
	});

	it('al pasar a tarjeta limpia el primer pago y los datos bancarios', () => {
		const { metodoPago, primerPagoDiferente, metodoPrimerPago, iban, titularNombre, titularPrimerApellido } =
			component['resumenForm'].controls;
		iban.setValue('ES0000000000000000000000');
		titularNombre.setValue('Ana');
		titularPrimerApellido.setValue('Pérez');
		primerPagoDiferente.setValue(true);
		metodoPrimerPago.setValue('BIZUM');

		metodoPago.setValue('TARJETA');
		expect(primerPagoDiferente.value).toBe(false);
		expect(primerPagoDiferente.disabled).toBe(true);
		expect(metodoPrimerPago.value).toBe('');
		expect(metodoPrimerPago.disabled).toBe(true);
		expect(iban.value).toBe('');
		expect(titularNombre.value).toBe('');
		expect(titularPrimerApellido.value).toBe('');
		expect(iban.valid).toBe(true);
		expect(component['mostrarAvisoPago']()).toBe(true);

		metodoPago.setValue('DOMICILIACION');
		expect(primerPagoDiferente.enabled).toBe(true);
		expect(iban.hasError('required')).toBe(true);
	});

	it('bloquea el primer pago diferente y solo envía el contrato actual', () => {
		const form = component['resumenForm'];
		form.patchValue({
			iban: 'ES0000000000000000000000',
			titularNombre: 'Ana',
			titularPrimerApellido: 'Pérez',
			aceptaTerminos: true
		});
		expect(form.valid).toBe(true);
		form.controls.primerPagoDiferente.setValue(true);
		form.controls.metodoPrimerPago.setValue('TARJETA');
		expect(form.valid).toBe(true);
		component['onProcesarPago']();
		expect(procesarContratacion).not.toHaveBeenCalled();

		form.controls.primerPagoDiferente.setValue(false);
		component['onProcesarPago']();
		expect(procesarContratacion).toHaveBeenCalledOnce();
		expect(procesarContratacion.mock.calls[0][0]).toEqual({
			metodoPago: 'DOMICILIACION',
			iban: 'ES0000000000000000000000'
		});
	});

	it('conserva la elección de domicilio y abre confirmación pendiente tras el éxito', () => {
		const form = component['resumenForm'];
		form.controls.telefono.clearValidators();
		form.controls.telefono.updateValueAndValidity();
		form.patchValue({
			email: 'ana@example.com',
			telefonoPais: 'ES',
			iban: 'ES0000000000000000000000',
			titularNombre: 'Ana',
			titularPrimerApellido: 'Pérez',
			aceptaTerminos: true,
			recibirDomicilio: true
		});
		expect(form.valid).toBe(true);

		component['onProcesarPago']();
		const respuesta = { identificadorCotizacion: 1, versionCotizacion: 1, numeroCotizacion: 200 };
		procesarContratacion.mock.calls[0][2](respuesta);

		expect(TestBed.inject(ConfirmacionContratacionStore).resultado()).toEqual({
			tipo: 'pendiente',
			respuesta,
			recibirDomicilio: true
		});
		expect(TestBed.inject(EmisionContratarStore).clear).toHaveBeenCalledOnce();
		expect(TestBed.inject(GlobalInsuranceStore).clearSessionAfterPurchase).toHaveBeenCalledOnce();
		expect(TestBed.inject(ConfiguracionTransversalStore).clear).toHaveBeenCalledOnce();
		expect(TestBed.inject(Router).navigate).toHaveBeenCalledWith(['/confirmacion']);
	});

	it('mantiene el envío actual para tarjeta en el resto de pagos', () => {
		const form = component['resumenForm'];
		form.patchValue({ aceptaTerminos: true });
		form.controls.metodoPago.setValue('TARJETA');
		expect(form.valid).toBe(true);

		component['onProcesarPago']();
		expect(procesarContratacion.mock.calls[0][0]).toEqual({
			metodoPago: 'TARJETA',
			iban: ''
		});
	});
});
