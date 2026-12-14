import { ComponentFixture, TestBed } from '@angular/core/testing';

import { IntervinientesComponent } from './intervinientes.component';
import { createEmptyPerson, Intervinientes } from '@mnv-autos/shared';

const createState = (): Intervinientes => ({
	tomadorEsPropietario: true,
	tomadorEsConductorHabitual: true,
	tomador: createEmptyPerson(),
	propietario: createEmptyPerson(),
	conductorHabitual: createEmptyPerson(),
	conductoresOcasionales: []
});

describe('IntervinientesComponent: carnet por defecto', () => {
	let component: IntervinientesComponent;
	let fixture: ComponentFixture<IntervinientesComponent>;
	let emitted: Intervinientes | undefined;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [IntervinientesComponent]
		})
			.overrideComponent(IntervinientesComponent, { set: { template: '' } })
			.compileComponents();

		fixture = TestBed.createComponent(IntervinientesComponent);
		component = fixture.componentInstance;
		fixture.componentRef.setInput('state', createState());
		fixture.componentRef.setInput('paises', []);
		fixture.componentRef.setInput('tiposCarnet', [{ value: 'B', label: 'Clase B' }]);
		fixture.componentRef.setInput('tipoCarnetPorDefecto', 'B');
		fixture.componentRef.setInput('maxConductoresOcasionales', 2);
		fixture.detectChanges();
		component.stateChange.subscribe(value => { emitted = value; });
	});

	it('asigna el valor por defecto a un conductor ocasional nuevo', () => {
		component.addConductorOcasional();
		expect(emitted?.conductoresOcasionales[0].tipoCarnet).toBe('B');
	});

	it('asigna el valor por defecto al crear un conductor habitual distinto', () => {
		component.onTomadorEsConductorHabitualChange(new CustomEvent('balChange', { detail: false }));
		expect(emitted?.conductorHabitual.tipoCarnet).toBe('B');
	});

	it('asigna el valor al tomador cuando pasa a ser conductor habitual', () => {
		const state = createState();
		fixture.componentRef.setInput('state', { ...state, tomadorEsConductorHabitual: false });
		fixture.detectChanges();

		component.onTomadorEsConductorHabitualChange(new CustomEvent('balChange', { detail: true }));
		expect(emitted?.tomador.tipoCarnet).toBe('B');
		expect(emitted?.conductorHabitual.tipoCarnet).toBe('B');
	});
	it('respeta el carnet ya elegido cuando el tomador pasa a conductor', () => {
		const state = createState();
		fixture.componentRef.setInput('state', {
			...state,
			tomadorEsConductorHabitual: false,
			tomador: { ...state.tomador, tipoCarnet: 'A' }
		});
		fixture.detectChanges();

		component.onTomadorEsConductorHabitualChange(new CustomEvent('balChange', { detail: true }));
		expect(emitted?.tomador.tipoCarnet).toBe('A');
		expect(emitted?.conductorHabitual.tipoCarnet).toBe('A');
	});

	it('asigna España al propietario cuando introduce un documento español sin nacionalidad', () => {
		const propietario = { ...createEmptyPerson(), numeroDocumento: '12345678Z' };
		component.onNumeroDocumentoBlur(propietario, 'propietario');
		expect(emitted?.propietario.pais).toBe('ES');
	});

	it('no sobrescribe la nacionalidad ya elegida', () => {
		const propietario = { ...createEmptyPerson(), numeroDocumento: '12345678Z', pais: 'FR' };
		component.onNumeroDocumentoBlur(propietario, 'propietario');
		expect(emitted?.propietario.pais).toBe('FR');
	});

});
