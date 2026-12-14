import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ResumenDataBlocksComponent } from './resumen-data-blocks.component';
import { proveedoresDePrueba } from '../../../../testing/test-providers';

describe('ResumenDataBlocksComponent', () => {
	let component: ResumenDataBlocksComponent;
	let fixture: ComponentFixture<ResumenDataBlocksComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [ResumenDataBlocksComponent],
			providers: [...proveedoresDePrueba()]
		}).compileComponents();

		fixture = TestBed.createComponent(ResumenDataBlocksComponent);
		component = fixture.componentInstance;
		await fixture.whenStable();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});
});
