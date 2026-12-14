import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AccesoriosAdicionalesComponent } from './accesorios-adicionales.component';
import { proveedoresDePrueba } from '../../../testing/test-providers';

describe('AccesoriosComponent', () => {
	let component: AccesoriosAdicionalesComponent;
	let fixture: ComponentFixture<AccesoriosAdicionalesComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [AccesoriosAdicionalesComponent],
			providers: [...proveedoresDePrueba()]
		}).compileComponents();

		fixture = TestBed.createComponent(AccesoriosAdicionalesComponent);
		component = fixture.componentInstance;
		await fixture.whenStable();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
