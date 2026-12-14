import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { DireccionClienteComponent, DireccionUiState } from './direccion-cliente.component';

const DIRECCION: DireccionUiState = {
	busquedaGoogle: '',
	codigoPostal: '',
	provincia: '',
	localidad: '',
	tipoVia: '',
	nombreVia: '',
	numero: ''
};

describe('DireccionClienteComponent', () => {
	let fixture: ComponentFixture<DireccionClienteComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [
				DireccionClienteComponent,
				TranslocoTestingModule.forRoot({
					langs: { es: {} },
					translocoConfig: { defaultLang: 'es' },
					preloadLangs: true
				})
			]
		}).compileComponents();

		fixture = TestBed.createComponent(DireccionClienteComponent);
		fixture.componentRef.setInput('direccion', DIRECCION);
		await fixture.whenStable();
	});

	it('should create', () => {
		expect(fixture.componentInstance).toBeTruthy();
	});

	it('pinta los campos en el orden: dirección, resto de domicilio, código postal, localidad, provincia', () => {
		const etiquetas = Array.from<HTMLElement>(fixture.nativeElement.querySelectorAll('bal-field-label')).map((label) =>
			label.textContent?.trim()
		);

		expect(etiquetas).toEqual([
			'direccion_cliente.label_busqueda_google',
			'direccion_cliente.label_otros',
			'direccion_cliente.label_codigo_postal',
			'direccion_cliente.label_localidad',
			'direccion_cliente.label_provincia'
		]);
	});
});
