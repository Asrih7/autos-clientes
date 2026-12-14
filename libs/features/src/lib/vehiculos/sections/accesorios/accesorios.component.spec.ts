import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AccesoriosComponent } from './accesorios.component';
import { Accesorio, VehiculoStateData } from '@mnv-autos/shared';

describe('AccesoriosComponent', () => {
	let component: AccesoriosComponent;
	let fixture: ComponentFixture<AccesoriosComponent>;

	const accesorio: Accesorio = {
		id: 1,
		idModeloVehiculo: 2,
		codigo: 'ACC-1',
		anyo: '2026',
		mes: 1,
		precio: 100,
		descripcion: 'Accesorio de prueba',
		categoria: 'O',
		descripcionTipoAccesorio: 'Opcionales'
	};

	const generico: Accesorio = {
		...accesorio,
		id: 2,
		categoria: 'G',
		descripcion: 'Accesorio genérico',
		descripcionTipoAccesorio: 'Genéricos'
	};

	const pack: Accesorio = {
		...accesorio,
		id: 3,
		categoria: 'P',
		descripcion: 'Pack de prueba',
		descripcionTipoAccesorio: 'Pack'
	};

	const setPestana = (pestana: 'GENERICOS' | 'FABRICANTE' | 'IMPORTE' | undefined): void => {
		fixture.componentRef.setInput('flowState', {
			tipoDeclaracionAccesorios: 'SI',
			accesoriosSeleccionados: [],
			pestanaAccesoriosActiva: pestana
		} as unknown as VehiculoStateData);
	};

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [AccesoriosComponent]
		})
			.overrideComponent(AccesoriosComponent, { set: { template: '' } })
			.compileComponents();

		fixture = TestBed.createComponent(AccesoriosComponent);
		component = fixture.componentInstance;
		setPestana('FABRICANTE');
		fixture.componentRef.setInput('cargandoAccesorios', false);
	});

	it('muestra la descripción del tipo sin perder el código de agrupación', () => {
		fixture.componentRef.setInput('accesoriosCatalog', [accesorio]);
		fixture.detectChanges();

		const [grupo] = component['accesoriosAgrupados']();
		expect(grupo.categoria).toBe('O');
		expect(grupo.etiqueta).toBe('Opcionales');
		expect(grupo.items).toEqual([accesorio]);
	});

	it('usa el código como etiqueta si la descripción no está disponible', () => {
		fixture.componentRef.setInput('accesoriosCatalog', [
			{ ...accesorio, descripcionTipoAccesorio: '  ' }
		]);
		fixture.detectChanges();

		expect(component['accesoriosAgrupados']()[0].etiqueta).toBe('O');
	});

	it('en Genéricos muestra solo los accesorios de tipo Genéricos', () => {
		setPestana('GENERICOS');
		fixture.componentRef.setInput('accesoriosCatalog', [accesorio, generico, pack]);
		fixture.detectChanges();

		const grupos = component['accesoriosAgrupados']();
		expect(grupos.map((g) => g.etiqueta)).toEqual(['Genéricos']);
		expect(grupos[0].items).toEqual([generico]);
	});

	it('en Fabricante muestra todos los tipos excepto Genéricos', () => {
		setPestana('FABRICANTE');
		fixture.componentRef.setInput('accesoriosCatalog', [accesorio, generico, pack]);
		fixture.detectChanges();

		const grupos = component['accesoriosAgrupados']();
		expect(grupos.map((g) => g.etiqueta)).toEqual(['Opcionales', 'Pack']);
	});

	it('en Fabricante no muestra nada si el catálogo solo tiene genéricos', () => {
		setPestana('FABRICANTE');
		fixture.componentRef.setInput('accesoriosCatalog', [generico]);
		fixture.detectChanges();

		expect(component['accesoriosAgrupados']()).toEqual([]);
	});

	it('reconoce Genéricos sin tener en cuenta tildes ni mayúsculas', () => {
		setPestana('GENERICOS');
		fixture.componentRef.setInput('accesoriosCatalog', [
			{ ...generico, descripcionTipoAccesorio: 'GENERICOS' }
		]);
		fixture.detectChanges();

		expect(component['accesoriosAgrupados']()[0].items).toHaveLength(1);
	});

	describe('confirmación de accesorios', () => {
		let confirmaciones: boolean[];

		beforeEach(() => {
			confirmaciones = [];
			component.confirmarAccesoriosTriggered.subscribe((v: boolean) => confirmaciones.push(v));
		});

		it('marcar un accesorio invalida la confirmación', () => {
			component['toggleAccesorio'](accesorio, true);
			expect(confirmaciones).toEqual([false]);
		});

		it('desmarcar un accesorio invalida la confirmación', () => {
			component['toggleAccesorio'](accesorio, false);
			expect(confirmaciones).toEqual([false]);
		});

		it('quitar un tag invalida la confirmación', () => {
			component['removeAccesorioTag'](accesorio);
			expect(confirmaciones).toEqual([false]);
		});

		it('cambiar de pestaña a Fabricante invalida la confirmación aunque se conserve la selección', () => {
			setPestana('GENERICOS');
			fixture.detectChanges();
			component['onSubTabChange']('FABRICANTE');
			expect(confirmaciones).toEqual([false]);
		});

		it('cambiar de pestaña a Genéricos invalida la confirmación', () => {
			component['onSubTabChange']('GENERICOS');
			expect(confirmaciones).toEqual([false]);
		});

		it('cambiar a Declarar solo importe no confirma y borra la selección', () => {
			component['onSubTabChange']('IMPORTE');
			expect(confirmaciones).toEqual([false]);
		});

		it('confirmar accesorios habilita la confirmación', () => {
			component['confirmarSeleccionFinal']();
			expect(confirmaciones).toEqual([true]);
		});
	});
});
