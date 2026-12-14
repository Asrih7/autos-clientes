import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VehiculosComponent } from './vehiculos.component';
import { proveedoresDePrueba } from '../testing/test-providers';

describe('VehiculosComponent', () => {
	let component: VehiculosComponent;
	let fixture: ComponentFixture<VehiculosComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [VehiculosComponent],
			providers: [...proveedoresDePrueba()]
		}).compileComponents();

		fixture = TestBed.createComponent(VehiculosComponent);
		component = fixture.componentInstance;
		await fixture.whenStable();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
