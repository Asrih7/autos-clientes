import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { InsuranceNavigationService } from '@mnv-autos-clientes/core';
import { CarVersion, P6VersionesService } from '@mnv-autos-clientes/data';
import { StepP6VersionesComponent } from './step-p6-versiones.component';

const version: CarVersion = {
	marca: { id: '1', nombre: 'Marca' },
	modelo: { id: '2', nombre: 'Modelo' },
	version: { id: '3', nombre: 'Versión' },
	cilindradaCc: 1600,
	potenciaCv: 120,
	numeroPuertas: '5',
	anioLanzamiento: '2020'
};

describe('StepP6VersionesComponent', () => {
	let fixture: ComponentFixture<StepP6VersionesComponent>;
	const seleccionarVersion = vi.fn();
	const siguiente = vi.fn();

	beforeEach(async () => {
		seleccionarVersion.mockClear();
		siguiente.mockClear();
		const listadoVersiones = signal([version]);

		await TestBed.configureTestingModule({
			imports: [
				StepP6VersionesComponent,
				TranslocoTestingModule.forRoot({
					langs: {
						es: {
							tarificacion: {
								step6: {
									boton_buscar: 'Buscar',
									boton_siguiente: 'Siguiente',
									boton_seleccionar: 'Seleccionar',
									titulos_tabla: {
										marca: 'Marca',
										modelo: 'Modelo',
										version: 'Versión',
										cilindrada: 'Cilindrada',
										potencia: 'Potencia',
										puertas: 'Puertas',
										fabricacion: 'Fabricación'
									}
								}
							}
						}
					},
					translocoConfig: { defaultLang: 'es' },
					preloadLangs: true
				})
			],
			providers: [
				{
					provide: P6VersionesService,
					useValue: {
						listadoVersiones: listadoVersiones.asReadonly(),
						vehiculoSlices: () => ({}),
						tipoFlujo: () => undefined,
						seleccionarVersion
					}
				},
				{
					provide: InsuranceNavigationService,
					useValue: { canGoForward: () => false, next: siguiente }
				}
			]
		}).compileComponents();

		fixture = TestBed.createComponent(StepP6VersionesComponent);
		fixture.detectChanges();
		await fixture.whenStable();
	});

	it('selecciona la versión desde la tarjeta móvil con el mismo flujo que la tabla', () => {
		const button: HTMLElement | null = fixture.nativeElement.querySelector('bal-card bal-button');
		expect(button).not.toBeNull();
		button?.click();
		expect(seleccionarVersion).toHaveBeenCalledWith('3', '2020');
		expect(siguiente).toHaveBeenCalledOnce();
	});
});
