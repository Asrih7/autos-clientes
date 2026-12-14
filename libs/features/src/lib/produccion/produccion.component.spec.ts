import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
	ConductoresStore,
	GuardarProyectoStateData,
	GuardarProyectoStore,
	SolicitarDerogacionStateData,
	SolicitarDerogacionStore,
	TuClienteStore
} from '@mnv-autos/data';
import { ProduccionComponent } from './produccion.component';
import { proveedoresDePrueba } from '../testing/test-providers';

describe('ProduccionComponent', () => {
	let fixture: ComponentFixture<ProduccionComponent>;
	let initializeGuardarProyecto: ReturnType<typeof vi.fn>;
	let initializeSolicitarDerogacion: ReturnType<typeof vi.fn>;
	let tomadorEsPropietario: ReturnType<typeof signal<boolean>>;

	const cliente = {
		documentoBusqueda: '12345678Z',
		flujoBusqueda: 'ENCONTRADO' as const,
		nombre: 'María',
		primerApellido: 'Pérez',
		segundoApellido: 'García',
		razonSocial: null,
		fechaNacimiento: '1990-01-01',
		tipoDocumento: 'DNI' as const,
		numeroDocumento: '12345678Z',
		nacionalidad: 'ES',
		direccion: {
			busquedaGoogle: 'Calle Mayor 1, 28001 Madrid',
			codigoPostal: '28001',
			provincia: 'Madrid',
			localidad: 'Madrid',
			tipoVia: 'Calle',
			nombreVia: 'Mayor',
			numero: '1'
		}
	};

	beforeEach(async () => {
		initializeGuardarProyecto = vi.fn();
		initializeSolicitarDerogacion = vi.fn();
		tomadorEsPropietario = signal(true);

		await TestBed.configureTestingModule({
			imports: [ProduccionComponent],
			providers: [
				...proveedoresDePrueba(),
				{ provide: TuClienteStore, useValue: { state: signal(cliente) } },
				{
					provide: ConductoresStore,
					useValue: { intervinientes: () => ({ tomadorEsPropietario: tomadorEsPropietario() }) }
				},
				{ provide: GuardarProyectoStore, useValue: { initializeData: initializeGuardarProyecto } },
				{ provide: SolicitarDerogacionStore, useValue: { initializeData: initializeSolicitarDerogacion } }
			]
		})
			.overrideComponent(ProduccionComponent, { set: { imports: [], template: '' } })
			.compileComponents();
	});

	it('prefills personal and address data when the policyholder is the owner', () => {
		fixture = TestBed.createComponent(ProduccionComponent);
		fixture.detectChanges();

		const guardarProyecto = initializeGuardarProyecto.mock.calls[0][0] as GuardarProyectoStateData;
		const solicitarDerogacion = initializeSolicitarDerogacion.mock.calls[0][0] as SolicitarDerogacionStateData;
		expect(guardarProyecto.datosPersonales.nombre).toBe('María');
		expect(guardarProyecto.datosPersonales.numeroDocumento).toBe('12345678Z');
		expect(guardarProyecto.direccion).toEqual(cliente.direccion);
		expect(guardarProyecto.nombreProyecto).toBe('');
		expect(solicitarDerogacion.datosPersonales).toEqual(guardarProyecto.datosPersonales);
		expect(solicitarDerogacion.direccion).toEqual(cliente.direccion);
		expect(solicitarDerogacion.notasDerogacion).toBe('');
		expect(solicitarDerogacion.datosPersonales).not.toBe(guardarProyecto.datosPersonales);
		expect(solicitarDerogacion.direccion).not.toBe(guardarProyecto.direccion);
		expect(solicitarDerogacion.comunicaciones).not.toBe(guardarProyecto.comunicaciones);
	});

	it('keeps personal data empty when the policyholder is not the owner', () => {
		tomadorEsPropietario.set(false);

		fixture = TestBed.createComponent(ProduccionComponent);
		fixture.detectChanges();

		const guardarProyecto = initializeGuardarProyecto.mock.calls[0][0] as GuardarProyectoStateData;
		const solicitarDerogacion = initializeSolicitarDerogacion.mock.calls[0][0] as SolicitarDerogacionStateData;
		expect(guardarProyecto.datosPersonales.nombre).toBeNull();
		expect(guardarProyecto.datosPersonales.numeroDocumento).toBeNull();
		expect(guardarProyecto.direccion).toEqual(cliente.direccion);
		expect(solicitarDerogacion.datosPersonales.nombre).toBeNull();
	});
});
