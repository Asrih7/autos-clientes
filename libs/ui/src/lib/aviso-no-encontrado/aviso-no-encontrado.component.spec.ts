import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AvisoNoEncontradoComponent } from './aviso-no-encontrado.component';

describe('AvisoNoEncontradoComponent', () => {
	let component: AvisoNoEncontradoComponent;
	let fixture: ComponentFixture<AvisoNoEncontradoComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [AvisoNoEncontradoComponent]
		}).compileComponents();

		fixture = TestBed.createComponent(AvisoNoEncontradoComponent);
		component = fixture.componentInstance;
		await fixture.whenStable();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
