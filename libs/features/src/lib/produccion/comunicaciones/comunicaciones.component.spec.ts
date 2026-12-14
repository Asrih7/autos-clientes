import { ComponentFixture, TestBed } from '@angular/core/testing';
import { createEmptyComunicaciones, ComunicacionesState } from '@mnv-autos/data';
import { ComunicacionesComponent } from './comunicaciones.component';
import { proveedoresDePrueba } from '../../testing/test-providers';

describe('ComunicacionesComponent', () => {
	let component: ComunicacionesComponent;
	let fixture: ComponentFixture<ComunicacionesComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [ComunicacionesComponent],
			providers: [...proveedoresDePrueba()]
		})
			.overrideComponent(ComunicacionesComponent, { set: { imports: [], template: '' } })
			.compileComponents();

		fixture = TestBed.createComponent(ComunicacionesComponent);
		component = fixture.componentInstance;
	});

	function setState(updated: Partial<ComunicacionesState>): void {
		fixture.componentRef.setInput('state', { ...createEmptyComunicaciones(), ...updated });
		fixture.detectChanges();
	}

	it('validates email in real time while keeping an empty optional value valid', () => {
		setState({ correoElectronico: '' });
		expect(component['emailInvalid']()).toBe(false);

		setState({ correoElectronico: 'correo-invalido' });
		expect(component['emailInvalid']()).toBe(true);

		setState({ correoElectronico: 'cliente@correo.com' });
		expect(component['emailInvalid']()).toBe(false);
	});

	it('validates international phone input in real time', () => {
		setState({ telefono: '123' });
		expect(component['phoneInvalid']()).toBe(true);

		setState({ telefono: '+34 612 345 678' });
		expect(component['phoneInvalid']()).toBe(true);

		setState({ telefono: '+34 612 345 678', telefonoPais: 'ES' });
		expect(component['phoneInvalid']()).toBe(false);

		setState({ telefono: '07123 456789', telefonoPais: 'GB' });
		expect(component['phoneInvalid']()).toBe(false);

		setState({ telefono: '07123 456789', telefonoPais: 'ES' });
		expect(component['phoneInvalid']()).toBe(true);
	});
});
