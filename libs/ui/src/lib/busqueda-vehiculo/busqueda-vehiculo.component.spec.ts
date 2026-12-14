import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BusquedaVehiculoComponent } from './busqueda-vehiculo.component';

describe('BusquedaVehiculoComponent', () => {
	let component: BusquedaVehiculoComponent;
	let fixture: ComponentFixture<BusquedaVehiculoComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [BusquedaVehiculoComponent]
		}).compileComponents();

		fixture = TestBed.createComponent(BusquedaVehiculoComponent);
		component = fixture.componentInstance;
		await fixture.whenStable();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
