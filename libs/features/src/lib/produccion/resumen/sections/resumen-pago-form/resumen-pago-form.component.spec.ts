import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ResumenPagoFormComponent } from './resumen-pago-form.component';
import { proveedoresDePrueba } from '../../../../testing/test-providers';

describe('ResumenPagoFormComponent', () => {
	let component: ResumenPagoFormComponent;
	let fixture: ComponentFixture<ResumenPagoFormComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [ResumenPagoFormComponent],
			providers: [...proveedoresDePrueba()]
		})
			.overrideComponent(ResumenPagoFormComponent, { set: { template: '' } })
			.compileComponents();

		fixture = TestBed.createComponent(ResumenPagoFormComponent);
		component = fixture.componentInstance;
		await fixture.whenStable();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
