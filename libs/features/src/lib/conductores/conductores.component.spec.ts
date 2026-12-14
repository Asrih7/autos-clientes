import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PaisesStore } from '@mnv-autos/data';
import { ConductoresComponent } from './conductores.component';
import { proveedoresDePrueba } from '../testing/test-providers';

describe('ConductoresComponent', () => {
	let component: ConductoresComponent;
	let fixture: ComponentFixture<ConductoresComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
            imports: [ConductoresComponent],
            providers: [
				...proveedoresDePrueba(),
                { provide: PaisesStore, useValue: { options: () => [], loading: () => false, error: () => false, cargarPaises: () => undefined } }
            ]
		}).compileComponents();

		fixture = TestBed.createComponent(ConductoresComponent);
		component = fixture.componentInstance;
		await fixture.whenStable();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
