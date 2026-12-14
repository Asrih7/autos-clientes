import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfiguracionApiService, GlobalInsuranceStore, PaisesStore } from '@mnv-autos/data';
import { of } from 'rxjs';
import { TuClienteComponent } from './tu-cliente.component';
import { proveedoresDePrueba } from '../testing/test-providers';

describe('TuClienteComponent', () => {
	let component: TuClienteComponent;
	let fixture: ComponentFixture<TuClienteComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [TuClienteComponent],
			providers: [
				...proveedoresDePrueba(),
				{ provide: PaisesStore, useValue: { options: signal([]), loading: signal(false), error: signal(false), cargarPaises: vi.fn() } },
				{
					provide: ConfiguracionApiService,
					useValue: {
						datosConfiguracionCampos: () => of([]),
						datosConfiguracionProductos: () => of([])
					}
				},
				{
					provide: GlobalInsuranceStore,
					useValue: {
						clearDatosConfiguracionTransversal: () => undefined,
						setDatosConfiguracionTransversal: () => undefined
					}
				}
			]
		}).compileComponents();

		fixture = TestBed.createComponent(TuClienteComponent);
		component = fixture.componentInstance;
		await fixture.whenStable();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
