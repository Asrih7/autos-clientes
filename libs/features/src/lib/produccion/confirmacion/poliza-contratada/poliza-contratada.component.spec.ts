import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { importProvidersFrom } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBaloiseDesignSystem } from '@baloise/ds-angular';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { StreamIO } from '@mnv-autos/core';
import type { PolizaContratada } from '@mnv-autos/data';
import { PolizaContratadaComponent } from './poliza-contratada.component';

const poliza: PolizaContratada = {
	nombreProducto: 'Póliza terceros + lunas',
	numeroPoliza: 'POL-123',
	cliente: 'Ana García',
	segmentacion: 'Platino',
	estado: 'Activa',
	estadoActivo: true,
	inicioCobertura: '10/09/2026',
	finCobertura: '10/09/2027',
	primaAnual: 369,
	moneda: 'EUR'
};

describe('PolizaContratadaComponent', () => {
	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [PolizaContratadaComponent],
			providers: [
				provideHttpClient(),
				provideHttpClientTesting(),
				provideBaloiseDesignSystem(),
				importProvidersFrom(
					TranslocoTestingModule.forRoot({
						langs: { es: {}, en: {} },
						translocoConfig: { defaultLang: 'es' },
						preloadLangs: true
					})
				)
			]
		}).compileComponents();
	});

	it('presenta los datos finales y la elección previa de domicilio', () => {
		const fixture = TestBed.createComponent(PolizaContratadaComponent);
		fixture.componentRef.setInput('poliza', poliza);
		fixture.componentRef.setInput('recibirDomicilio', true);
		fixture.detectChanges();

		const contenido: HTMLElement = fixture.nativeElement;
		expect(contenido.textContent).toContain(poliza.numeroPoliza);
		expect(contenido.textContent).toContain(poliza.cliente);
		expect(contenido.textContent).toContain('369');
		const casilla = contenido.querySelector('bal-checkbox');
		expect(casilla?.checked).toBe(true);
		expect(casilla?.readonly).toBe(true);
	});

	it('avisa cuando el PDF no está disponible y descarga el documento cuando se proporciona', () => {
		const fixture = TestBed.createComponent(PolizaContratadaComponent);
		fixture.componentRef.setInput('poliza', poliza);
		fixture.componentRef.setInput('recibirDomicilio', false);
		fixture.detectChanges();
		const component = fixture.componentInstance;

		component['descargarPoliza']();
		expect(component['errorDescarga']()).toBe('no_disponible');

		fixture.componentRef.setInput('poliza', { ...poliza, documentoPdfUrl: '/poliza.pdf' });
		fixture.detectChanges();
		const download = vi.spyOn(StreamIO, 'downloadPdf').mockImplementation(() => undefined);
		component['descargarPoliza']();
		const request = TestBed.inject(HttpTestingController).expectOne(new URL('/poliza.pdf', document.baseURI).href);
		request.flush(new Blob(['%PDF-1.4'], { type: 'application/pdf' }));

		expect(download).toHaveBeenCalledWith(expect.any(Blob), 'poliza-POL-123.pdf');
		expect(component['errorDescarga']()).toBeNull();
		TestBed.inject(HttpTestingController).verify();
	});
});
