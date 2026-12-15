import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GridTarjetasComponent } from './grid-tarjetas.component';

describe('GridTarjetasComponent', () => {
	let component: GridTarjetasComponent;
	let fixture: ComponentFixture<GridTarjetasComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [GridTarjetasComponent]
		}).compileComponents();

		fixture = TestBed.createComponent(GridTarjetasComponent);
		component = fixture.componentInstance;
		fixture.componentRef.setInput('elementos', []);
		await fixture.whenStable();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});

	it('permite seleccionar una tarjeta con el teclado', () => {
		const selected = vi.fn();
		component.elementoClick.subscribe(selected);
		fixture.componentRef.setInput('elementos', [{ id: '1', nombre: 'Marca' }]);
		fixture.detectChanges();

		const card: HTMLElement | null = fixture.nativeElement.querySelector('bal-card');
		expect(card?.getAttribute('tabindex')).toBe('0');
		card?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

		expect(selected).toHaveBeenCalledWith({ id: '1', nombre: 'Marca' });
	});
});
