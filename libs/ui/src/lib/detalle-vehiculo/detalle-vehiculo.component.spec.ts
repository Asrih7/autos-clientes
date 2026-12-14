import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DetalleVehiculoComponent } from './detalle-vehiculo.component';

describe('DetalleVehiculoComponent', () => {
	let component: DetalleVehiculoComponent;
	let fixture: ComponentFixture<DetalleVehiculoComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [DetalleVehiculoComponent]
		}).compileComponents();

		fixture = TestBed.createComponent(DetalleVehiculoComponent);
		component = fixture.componentInstance;
		await fixture.whenStable();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
