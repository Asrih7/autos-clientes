import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import {
	ConductoresStore,
	createInitialClienteStateData,
	createInitialDatosContratacionState,
	DatosContratacionStore,
	PaisesStore,
	PrimasYCoberturasStore,
	VehiculosSelectionStore
} from '@mnv-autos/data';
import { createInitialSeguroAnteriorState } from '@mnv-autos/shared';
import { proveedoresDePrueba } from '../../testing/test-providers';
import { DatosContratacionComponent } from './datos-contratacion.component';

describe('DatosContratacionComponent', () => {
	let component: DatosContratacionComponent;
	let fixture: ComponentFixture<DatosContratacionComponent>;

	const isComplete = signal(true);
	const isVerificando = signal(false);
	const navigate = vi.fn();
	const guardarProyecto = vi.fn();
	const inicializar = vi.fn();
	const cargarAseguradoras = vi.fn();
	const cargarPaises = vi.fn();
	const actualizarPersona = vi.fn();
	const actualizarTomador = vi.fn();
	const reiniciarVerificacionVehiculo = vi.fn();
	const reiniciarVerificacionSeguro = vi.fn();

	const store = {
		state: signal(createInitialDatosContratacionState()),
		isComplete,
		isVerificando,
		mostrarVerificacionVehiculo: signal(true),
		mostrarVerificacionSeguro: signal(true),
		inicializar,
		reiniciarVerificacionVehiculo,
		reiniciarVerificacionSeguro,
		confirmarMatricula: vi.fn(),
		confirmarSeguro: vi.fn(),
		actualizarBeneficiarios: vi.fn(),
		tomador: signal(createInitialClienteStateData().tomador),
		intervinientes: signal([]),
		actualizarTomador,
		actualizarPersona
	};

	beforeEach(async () => {
		vi.clearAllMocks();
		isComplete.set(true);
		isVerificando.set(false);

		await TestBed.configureTestingModule({
			imports: [DatosContratacionComponent],
			providers: [
				...proveedoresDePrueba(),
				{ provide: Router, useValue: { navigate } },
				{ provide: DatosContratacionStore, useValue: store },
				{
					provide: ConductoresStore,
					useValue: {
						aseguradorasDropdown: signal([]),
						seguroAnterior: signal(createInitialSeguroAnteriorState()),
						cargarAseguradoras
					}
				},
				{ provide: VehiculosSelectionStore, useValue: { state: signal({ matricula: null }) } },
				{ provide: PaisesStore, useValue: { options: signal([]), cargarPaises } },
				{ provide: PrimasYCoberturasStore, useValue: { guardarProyecto } }
			]
		})
			.overrideComponent(DatosContratacionComponent, { set: { template: '' } })
			.compileComponents();

		fixture = TestBed.createComponent(DatosContratacionComponent);
		component = fixture.componentInstance;
	});

	it('al entrar inicializa el store y carga los catálogos', () => {
		fixture.detectChanges();
		expect(inicializar).toHaveBeenCalledOnce();
		expect(cargarAseguradoras).toHaveBeenCalledOnce();
		expect(cargarPaises).toHaveBeenCalledOnce();
	});

	it('"Revisar y contratar" navega a Resumen cuando todo está completo', () => {
		component['onRevisarYContratar']();
		expect(navigate).toHaveBeenCalledWith(['/produccion/resumen']);
	});

	it('"Revisar y contratar" no navega si falta algo o hay una verificación en curso', () => {
		isComplete.set(false);
		component['onRevisarYContratar']();

		isComplete.set(true);
		isVerificando.set(true);
		component['onRevisarYContratar']();

		expect(navigate).not.toHaveBeenCalled();
	});

	it('"Paso anterior" vuelve a Primas y coberturas', () => {
		component['onPasoAnterior']();
		expect(navigate).toHaveBeenCalledWith(['/primas-y-coberturas']);
	});

	it('"Guardar proyecto" se comporta como en Primas y coberturas', () => {
		component['onGuardarProyecto']();
		expect(guardarProyecto).toHaveBeenCalledOnce();
	});

	it('todo lo que se edita pasa por el store de contratación, que decide dónde se guarda', () => {
		component['onTomadorChange']({ nombre: 'Ana', correoElectronico: 'ana@example.com' });
		expect(actualizarTomador).toHaveBeenCalledWith({ nombre: 'Ana', correoElectronico: 'ana@example.com' });

		component['onIntervinienteChange']({ rol: 'propietario' }, { nombre: 'Luis' });
		expect(actualizarPersona).toHaveBeenCalledWith({ rol: 'propietario' }, { nombre: 'Luis' });
	});

	it('editar la matrícula o el seguro reinicia su verificación', () => {
		component['onMatriculaEditada']();
		component['onSeguroEditado']();
		expect(reiniciarVerificacionVehiculo).toHaveBeenCalledOnce();
		expect(reiniciarVerificacionSeguro).toHaveBeenCalledOnce();
	});
});
