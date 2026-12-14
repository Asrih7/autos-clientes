import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GrupoEscenarios, PrimasYCoberturasStore } from '@mnv-autos/data';
import { PrimasYCoberturasComponent } from './primas-y-coberturas.component';
import { proveedoresDePrueba } from '../testing/test-providers';

describe('PrimasYCoberturasComponent', () => {
	let component: PrimasYCoberturasComponent;
	let fixture: ComponentFixture<PrimasYCoberturasComponent>;
	let cotizar: ReturnType<typeof vi.fn>;
	let cargarCampos: ReturnType<typeof vi.fn>;
	let modalidadesAgrupadas: ReturnType<typeof signal<GrupoEscenarios[]>>;
	let grupoSeleccionado: ReturnType<typeof signal<string | null>>;

	beforeEach(async () => {
		cotizar = vi.fn();
		cargarCampos = vi.fn();
		modalidadesAgrupadas = signal<GrupoEscenarios[]>([]);
		grupoSeleccionado = signal<string | null>(null);

		await TestBed.configureTestingModule({
			imports: [PrimasYCoberturasComponent],
			providers: [
				...proveedoresDePrueba(),
				{
					provide: PrimasYCoberturasStore,
					useValue: {
						modalidadesAgrupadas,
						grupoSeleccionado,
						cargarCampos,
						cotizar
					}
				}
			]
		})
			.overrideComponent(PrimasYCoberturasComponent, { set: { imports: [], template: '' } })
			.compileComponents();

		fixture = TestBed.createComponent(PrimasYCoberturasComponent);
		component = fixture.componentInstance;
	});

	it('loads configuration and requests the price grid when it is empty', () => {
		fixture.detectChanges();

		expect(cargarCampos).toHaveBeenCalledOnce();
		expect(cotizar).toHaveBeenCalledOnce();
	});

	it('does not request the price grid when it is already loaded', () => {
		modalidadesAgrupadas.set([
			{
				codigo: 'TERCEROS',
				descripcion: 'Terceros',
				orden: 1,
				coberturasOpcionales: [],
				escenarios: []
			}
		]);

		fixture.detectChanges();

		expect(cargarCampos).toHaveBeenCalledOnce();
		expect(cotizar).not.toHaveBeenCalled();
	});

	it('exposes the optional coverages of the selected group', () => {
		const coberturasOpcionales: GrupoEscenarios['coberturasOpcionales'] = [
			{
				codigo: 'CXC',
				descripcion: 'Coche por coche',
				contratada: false,
				codigoRelacion: 'TERCEROS'
			}
		];
		modalidadesAgrupadas.set([
			{
				codigo: 'TERCEROS',
				descripcion: 'Terceros',
				orden: 1,
				coberturasOpcionales,
				escenarios: []
			}
		]);
		grupoSeleccionado.set('TERCEROS');

		expect(component.coberturasOpcionalesDelGrupo()).toBe(coberturasOpcionales);
	});
});
