/// <reference types="google.maps" />

import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router } from '@angular/router';
import { GlobalInsuranceStore, SimulacionStore } from '@mnv-autos/data';
import { Subject } from 'rxjs';
import { InsuranceFlowService } from './insurance-flow.service';

describe('InsuranceFlowService', () => {
	it('keeps production as the active wizard step and resolves each nested view title', () => {
		const routerEvents = new Subject<NavigationEnd>();

		TestBed.configureTestingModule({
			providers: [
				InsuranceFlowService,
				{ provide: SimulacionStore, useValue: { isComplete: signal(false) } },
				{
					provide: Router,
					useValue: {
						url: '/produccion/derogacion',
						events: routerEvents.asObservable()
					}
				},
				{
					provide: GlobalInsuranceStore,
					useValue: {
						isClienteComplete: signal(true),
						isVehiculoComplete: signal(true),
						isConductoresComplete: signal(true),
						isPrimasCoberturasComplete: signal(false),
						isFinalFlowComplete: signal(false)
					}
				}
			]
		});

		const service = TestBed.inject(InsuranceFlowService);

		expect(service.activeRouteStep()).toBe('produccion');
		expect(service.currentStepTitle()).toBe('features.produccion.derogaciones.titulo');
		expect(service.productionStepLabelKey()).toBe('features.produccion.paso.solicitar_derogacion');

		routerEvents.next(new NavigationEnd(1, '/produccion', '/produccion/derogacion'));

		expect(service.activeRouteStep()).toBe('produccion');

		routerEvents.next(new NavigationEnd(2, '/produccion/guardar-proyecto', '/produccion/guardar-proyecto'));

		expect(service.currentStepTitle()).toBe('features.produccion.guardar_proyecto.titulo');
		expect(service.productionStepLabelKey()).toBe('features.produccion.paso.generar_proyecto');

		routerEvents.next(new NavigationEnd(3, '/produccion/resumen', '/produccion/resumen'));

		expect(service.currentStepTitle()).toBe('features.produccion.resumen.titulo');
		expect(service.productionStepLabelKey()).toBe('features.produccion.paso.resumen');

		routerEvents.next(
			new NavigationEnd(4, '/produccion/datos-contratacion', '/produccion/datos-contratacion')
		);

		expect(service.activeRouteStep()).toBe('produccion');
		expect(service.currentStepTitle()).toBe('features.produccion.datos_contratacion.titulo');
		expect(service.productionStepLabelKey()).toBe('features.produccion.paso.resumen');
	});

	it('recalcula la validez de Conductores al regresar desde Primas sin editar campos', () => {
		const routerEvents = new Subject<NavigationEnd>();
		const conductoresCompletos = signal(true);
		TestBed.configureTestingModule({
			providers: [
				InsuranceFlowService,
				{ provide: Router, useValue: { url: '/conductores', events: routerEvents.asObservable() } },
				{ provide: SimulacionStore, useValue: { isComplete: signal(false) } },
				{ provide: GlobalInsuranceStore, useValue: {
					isClienteComplete: signal(true),
					isVehiculoComplete: signal(true),
					isConductoresComplete: conductoresCompletos,
					isPrimasCoberturasComplete: signal(false),
					isFinalFlowComplete: signal(false),
					primasDisableMainActions: signal(false)
				} }
			]
		});

		const service = TestBed.inject(InsuranceFlowService);
		expect(service.isCurrentPageValid()).toBe(true);

		routerEvents.next(new NavigationEnd(1, '/primas-y-coberturas', '/primas-y-coberturas'));
		expect(service.activeRouteStep()).toBe('primas-y-coberturas');

		routerEvents.next(new NavigationEnd(2, '/conductores', '/conductores'));
		expect(service.isCurrentPageValid()).toBe(true);

		conductoresCompletos.set(false);
		expect(service.isCurrentPageValid()).toBe(false);
	});

});
