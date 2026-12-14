import { importProvidersFrom } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { provideBaloiseDesignSystem } from '@baloise/ds-angular';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { ConfirmacionContratacionStore } from '@mnv-autos/data';
import { ConfirmacionContratacionComponent } from './confirmacion-contratacion.component';

describe('ConfirmacionContratacionComponent', () => {
	it('muestra confirmación pendiente sin pedir otro pago y borra el estado al salir', async () => {
		await TestBed.configureTestingModule({
			imports: [ConfirmacionContratacionComponent],
			providers: [
				{ provide: Router, useValue: { navigate: vi.fn() } },
				provideBaloiseDesignSystem(),
				importProvidersFrom(
					TranslocoTestingModule.forRoot({
						langs: {
							es: {
								features: {
									produccion: {
										confirmacion: {
											seguro_contratado: {
												pendiente_titulo: 'Confirmación pendiente',
												pendiente_descripcion: 'El pago se ha procesado.',
												inicio: 'Inicio'
											}
										}
									}
								}
							}
						},
						translocoConfig: { defaultLang: 'es' },
						preloadLangs: true
					})
				)
			]
		}).compileComponents();
		const store = TestBed.inject(ConfirmacionContratacionStore);
		store.guardarRespuesta({ identificadorCotizacion: 1, versionCotizacion: 1, numeroCotizacion: 200 }, true);

		const fixture = TestBed.createComponent(ConfirmacionContratacionComponent);
		fixture.detectChanges();
		await fixture.whenStable();
		fixture.detectChanges();
		const contenido: HTMLElement = fixture.nativeElement;
		expect(contenido.textContent).toContain('Confirmación pendiente');
		expect(contenido.textContent).toContain('El pago se ha procesado.');
		expect(contenido.textContent).not.toContain('Procesar pago');

		fixture.destroy();
		expect(store.resultado()).toBeNull();
	});
});
