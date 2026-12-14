import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { InsuranceFlowService, WizardStep } from '@mnv-autos/core';
import { ConfiguracionTransversalStore, GlobalInsuranceStore, PrimasYCoberturasStore, SimulacionStore } from '@mnv-autos/data';
import { ShellComponent } from './shell.component';
import { proveedoresDePrueba } from '../testing/test-providers';

describe('ShellComponent', () => {
	let component: ShellComponent;
	let fixture: ComponentFixture<ShellComponent>;
	let activeRouteStep: ReturnType<typeof signal<WizardStep>>;
	let navigate: ReturnType<typeof vi.fn>;
	let guardarProyecto: ReturnType<typeof vi.fn>;

	beforeEach(async () => {
		activeRouteStep = signal<WizardStep>('tu-cliente');
		navigate = vi.fn(() => Promise.resolve(true));
		guardarProyecto = vi.fn();

		await TestBed.configureTestingModule({
			imports: [ShellComponent],
			providers: [
				...proveedoresDePrueba(),
				{ provide: Router, useValue: { navigate } },
				{ provide: ConfiguracionTransversalStore, useValue: {} },
				{ provide: GlobalInsuranceStore, useValue: {} },
				{ provide: PrimasYCoberturasStore, useValue: { guardarProyecto } },
				{ provide: SimulacionStore, useValue: { isComplete: signal(false) } },
				{
					provide: InsuranceFlowService,
					useValue: {
						activeRouteStep,
						stepsSequence: ['tu-cliente', 'vehiculos', 'intervinientes', 'primas-y-coberturas', 'produccion']
					}
				}
			]
		})
			.overrideComponent(ShellComponent, { set: { imports: [], template: '' } })
			.compileComponents();

		fixture = TestBed.createComponent(ShellComponent);
		component = fixture.componentInstance;
	});

	it('creates the shell', () => {
		expect(component).toBeTruthy();
	});

	it('regresa de Primas a Conductores con Atrás del asistente', () => {
		activeRouteStep.set('primas-y-coberturas');

		component['onBack']();

		expect(navigate).toHaveBeenCalledWith(['/conductores']);
	});

	it('opens Guardar proyecto from the global prices action', () => {
		activeRouteStep.set('primas-y-coberturas');

		component['onNext']();

		expect(guardarProyecto).toHaveBeenCalledOnce();
		expect(navigate).toHaveBeenCalledWith(['/produccion/guardar-proyecto']);
	});
});
