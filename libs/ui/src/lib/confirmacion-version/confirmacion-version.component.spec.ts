import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmacionVersionComponent } from './confirmacion-version.component';

describe('ConfirmacionVersionComponent', () => {
	let component: ConfirmacionVersionComponent;
	let fixture: ComponentFixture<ConfirmacionVersionComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [ConfirmacionVersionComponent]
		}).compileComponents();

		fixture = TestBed.createComponent(ConfirmacionVersionComponent);
		component = fixture.componentInstance;
		await fixture.whenStable();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
