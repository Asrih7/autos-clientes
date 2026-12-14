import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { DatosContratacionStore, PrimasYCoberturasStore } from '@mnv-autos/data';
import { datosContratacionCompletaGuard, produccionWorkflowGuard } from './produccion.guard';

describe('guards de producción', () => {
	const viewSelected = signal<string | null>('RESUMEN');
	const datosComplete = signal(false);

	// createUrlTree se simula para poder comparar el destino directamente
	const router = { createUrlTree: vi.fn((commands: string[]) => commands.join('/')) };

	const run = (guard: typeof produccionWorkflowGuard, url = '/produccion') =>
		TestBed.runInInjectionContext(() => guard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot));

	beforeEach(() => {
		router.createUrlTree.mockClear();
		viewSelected.set('RESUMEN');
		datosComplete.set(false);
		TestBed.configureTestingModule({
			providers: [
				{ provide: Router, useValue: router },
				{ provide: PrimasYCoberturasStore, useValue: { state: () => ({ viewSelected: viewSelected() }) } },
				{ provide: DatosContratacionStore, useValue: { isComplete: datosComplete } }
			]
		});
	});

	describe('produccionWorkflowGuard', () => {
		it('"Contratar" (RESUMEN) entra primero en Datos de contratación', () => {
			expect(run(produccionWorkflowGuard)).toBe('/produccion/datos-contratacion');
			expect(run(produccionWorkflowGuard, '/produccion/')).toBe('/produccion/datos-contratacion');
		});

		it('mantiene los destinos de guardar proyecto y derogación', () => {
			viewSelected.set('GUARDAR_PROYECTO');
			expect(run(produccionWorkflowGuard)).toBe('/produccion/guardar-proyecto');
			viewSelected.set('DEROGACIONES');
			expect(run(produccionWorkflowGuard)).toBe('/produccion/derogacion');
		});

		it('no interviene en las subrutas', () => {
			expect(run(produccionWorkflowGuard, '/produccion/datos-contratacion')).toBe(true);
			expect(run(produccionWorkflowGuard, '/produccion/resumen?x=1')).toBe(true);
		});
	});

	describe('datosContratacionCompletaGuard', () => {
		it('redirige a Datos de contratación mientras esté incompleta', () => {
			expect(run(datosContratacionCompletaGuard, '/produccion/resumen')).toBe('/produccion/datos-contratacion');
		});

		it('deja pasar a Resumen cuando está completa', () => {
			datosComplete.set(true);
			expect(run(datosContratacionCompletaGuard, '/produccion/resumen')).toBe(true);
		});
	});
});
