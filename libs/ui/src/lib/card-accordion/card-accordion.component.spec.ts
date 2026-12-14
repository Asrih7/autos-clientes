import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CardAccordionComponent } from './card-accordion.component';

describe('CardAccordionComponent', () => {
	let component: CardAccordionComponent;
	let fixture: ComponentFixture<CardAccordionComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [CardAccordionComponent]
		}).compileComponents();

		fixture = TestBed.createComponent(CardAccordionComponent);
		component = fixture.componentInstance;
		// `title` es obligatorio: debe existir antes del primer render
		fixture.componentRef.setInput('title', 'Tomador');
		await fixture.whenStable();
	});

	it('should create', () => {
		expect(component).toBeTruthy();
	});

	it('es plegable por defecto y muestra el trigger', () => {
		fixture.componentRef.setInput('title', 'Tomador');
		fixture.detectChanges();

		const host: HTMLElement = fixture.nativeElement;
		expect(host.querySelector('bal-accordion')).not.toBeNull();
		expect(host.querySelector('bal-accordion-trigger')).not.toBeNull();
	});

	it('con collapsible=false muestra título y contenido sin accordion ni trigger', () => {
		fixture.componentRef.setInput('title', 'Vehículo');
		fixture.componentRef.setInput('collapsible', false);
		fixture.detectChanges();

		const host: HTMLElement = fixture.nativeElement;
		expect(host.querySelector('bal-accordion')).toBeNull();
		expect(host.querySelector('bal-accordion-trigger')).toBeNull();
		expect(host.textContent).toContain('Vehículo');
	});
});
