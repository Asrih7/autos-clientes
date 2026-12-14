import { computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
	NotificationBusService,
	createInitialIntervinientesState,
	createInitialSeguroAnteriorState
} from '@mnv-autos/shared';
import { createInitialVehiculoStateData } from '@mnv-autos/shared';
import { Observable, of, throwError } from 'rxjs';
import { createInitialClienteStateData } from '../models/cliente-state.model';
import { createEmptyBeneficiarioPersona } from '../models/datos-contratacion.model';
import { PolizaAnterior } from '../models/poliza-anterior.model';
import { POLIZA_ANTERIOR_LOOKUP, POLIZA_VERIFICACION_SIMULADA } from '../services/api/poliza-anterior.service';
import { ValidacionMatriculaService } from '../services/api/validacion-matricula.service';
import { VehiculoCatalogoService } from '../services/api/vehiculo-catalogo.service';
import { ConductoresStore } from './conductores.store';
import { DatosContratacionStore } from './datos-contratacion.store';
import { TuClienteStore } from './tu-cliente.store';
import { VehiculosSelectionStore } from './vehiculo-selection.store';

describe('DatosContratacionStore', () => {
	const vehiculo = signal({
		...createInitialVehiculoStateData(),
		matricula: null as string | null,
		marcaSeleccionada: { id: 'M1', nombre: 'Seat', orden: 0, logoUrl: '' },
		modeloSeleccionado: { id: 'MO1', nombre: 'Ibiza' },
		fechaPrimeraMatriculacion: '2020-05-10'
	});
	const conductores = signal({
		intervinientes: createInitialIntervinientesState(),
		seguroAnterior: createInitialSeguroAnteriorState(),
		alta: { fechaInicio: '', confirmacion: true }
	});
	const cliente = signal(createInitialClienteStateData());

	let vehiculosUpdate: ReturnType<typeof vi.fn>;
	let actualizarSeguro: ReturnType<typeof vi.fn>;
	let actualizarPersonaContratacion: ReturnType<typeof vi.fn>;
	let validar: ReturnType<typeof vi.fn>;
	let buscarPorMatricula: ReturnType<typeof vi.fn>;
	let consultar: ReturnType<typeof vi.fn>;
	let emit: ReturnType<typeof vi.fn>;

	const apiVehiculo = (marca = 'M1', fecha = '2020-05-10') => ({
		fechaPrimeraMatriculacion: fecha,
		versiones: [{ marca: { id: marca }, modelo: { id: 'MO1' } }]
	});

	const store = () => TestBed.inject(DatosContratacionStore);

	beforeEach(() => {
		vehiculo.update((v) => ({ ...v, matricula: null }));
		conductores.set({
			intervinientes: createInitialIntervinientesState(),
			seguroAnterior: createInitialSeguroAnteriorState(),
			alta: { fechaInicio: '', confirmacion: true }
		});
		cliente.set(createInitialClienteStateData());

		vehiculosUpdate = vi.fn();
		actualizarSeguro = vi.fn();
		actualizarPersonaContratacion = vi.fn();
		validar = vi.fn(() => of({ valida: true, matriculaNormalizada: '1234ABC' }));
		buscarPorMatricula = vi.fn(() => of(apiVehiculo()));
		consultar = vi.fn((): Observable<PolizaAnterior> => of({ aniosCompania: '3', numeroSiniestros: '0' }));
		emit = vi.fn();

		TestBed.configureTestingModule({
			providers: [
				{ provide: VehiculosSelectionStore, useValue: { state: vehiculo, updateData: vehiculosUpdate } },
				{
					provide: ConductoresStore,
					useValue: {
						state: conductores,
						actualizarSeguroAnterior: actualizarSeguro,
						actualizarPersonaContratacion,
						intervinientesContratacion: signal([])
					}
				},
				{
					provide: TuClienteStore,
					useValue: {
						tomador: computed(() => cliente().tomador),
						updateTomador: (cambios: object) => cliente.update((c) => ({ ...c, tomador: { ...c.tomador, ...cambios } }))
					}
				},
				{ provide: ValidacionMatriculaService, useValue: { validar } },
				{ provide: VehiculoCatalogoService, useValue: { buscarPorMatricula } },
				{ provide: POLIZA_ANTERIOR_LOOKUP, useValue: { consultar } },
				{ provide: NotificationBusService, useValue: { emit } }
			]
		});
	});

	describe('inicializar', () => {
		it('oculta la tarjeta del vehículo si la matrícula ya está informada', () => {
			vehiculo.update((v) => ({ ...v, matricula: '1234ABC' }));
			const s = store();
			s.inicializar();
			expect(s.mostrarVerificacionVehiculo()).toBe(false);
		});

		it('muestra la tarjeta del vehículo si falta la matrícula', () => {
			const s = store();
			s.inicializar();
			expect(s.mostrarVerificacionVehiculo()).toBe(true);
			expect(s.state().verificacionVehiculo.estado).toBe('PENDIENTE');
		});

		it('oculta la tarjeta del seguro si no hay seguro vigente o ya están los 5 dígitos', () => {
			const s = store();
			s.inicializar();
			expect(s.mostrarVerificacionSeguro()).toBe(false);

			s.clear();
			conductores.update((c) => ({
				...c,
				seguroAnterior: { ...c.seguroAnterior, seguroAnterior: true, aseguradoraId: '0001', digitosPoliza: '12345' }
			}));
			s.inicializar();
			expect(s.mostrarVerificacionSeguro()).toBe(false);
		});

		it('muestra la tarjeta del seguro con la aseguradora ya declarada si faltan los dígitos', () => {
			conductores.update((c) => ({
				...c,
				seguroAnterior: { ...c.seguroAnterior, seguroAnterior: true, aseguradoraId: '0001', siniestros: '0' }
			}));
			const s = store();
			s.inicializar();
			expect(s.mostrarVerificacionSeguro()).toBe(true);
			expect(s.state().verificacionSeguro.estado).toBe('PENDIENTE');
		});
	});

	describe('precarga de beneficiarios con el tomador', () => {
		const tomadorPersona = {
			documento: 'DNI',
			numeroDocumento: '12345678z',
			pais: 'FR',
			nombre: 'Ana',
			primerApellido: 'Pérez',
			segundoApellido: 'Gil'
		};

		it('copia los datos del tomador persona física en los daños y deja vacía la garantía', () => {
			cliente.update((c) => ({ ...c, tomador: { ...c.tomador, ...tomadorPersona } as typeof c.tomador }));
			const s = store();
			s.inicializar();
			const esperado = {
				nombre: 'Ana',
				primerApellido: 'Pérez',
				segundoApellido: 'Gil',
				dni: '12345678Z',
				nacionalidad: 'FR'
			};
			expect(s.state().beneficiarios.danios).toEqual(esperado);
			expect(s.state().beneficiarios.garantia).toEqual(createEmptyBeneficiarioPersona());
		});

		it('si el tomador es empresa, la razón social va en el nombre', () => {
			cliente.update((c) => ({
				...c,
				tomador: {
					...c.tomador,
					documento: 'CIF',
					numeroDocumento: 'B12345678',
					razonSocial: 'Acme SL',
					pais: null
				} as typeof c.tomador
			}));
			const s = store();
			s.inicializar();
			expect(s.state().beneficiarios.danios).toEqual({
				nombre: 'Acme SL',
				primerApellido: '',
				segundoApellido: '',
				dni: 'B12345678',
				nacionalidad: 'ES'
			});
		});

		it('no pisa un beneficiario ya editado al volver a entrar', () => {
			cliente.update((c) => ({ ...c, tomador: { ...c.tomador, ...tomadorPersona } as typeof c.tomador }));
			const s = store();
			s.inicializar();
			s.actualizarBeneficiarios({
				danios: { ...s.state().beneficiarios.danios, nombre: 'Luis' }
			});
			s.inicializar();
			expect(s.state().beneficiarios.danios.nombre).toBe('Luis');
		});
	});

	describe('reentrada tras completar datos en pasos anteriores', () => {
		it('oculta la tarjeta del vehículo si la matrícula se informa en "Vehículos" después de la primera visita', () => {
			const s = store();
			s.inicializar();
			expect(s.mostrarVerificacionVehiculo()).toBe(true);

			vehiculo.update((v) => ({ ...v, matricula: '1234ABC' }));
			s.inicializar();

			expect(s.mostrarVerificacionVehiculo()).toBe(false);
			expect(s.verificacionesOk()).toBe(true);
		});

		it('también si la verificación anterior había dado un desajuste o un error', () => {
			buscarPorMatricula.mockReturnValue(of(apiVehiculo('OTRA')));
			const s = store();
			s.inicializar();
			s.confirmarMatricula('9999ZZZ');
			expect(s.state().verificacionVehiculo.estado).toBe('NO_COINCIDE');

			vehiculo.update((v) => ({ ...v, matricula: '1234ABC' }));
			s.inicializar();

			expect(s.state().verificacionVehiculo.estado).toBe('NO_REQUERIDA');
			expect(s.verificacionesOk()).toBe(true);
		});

		it('conserva el banner verde de una matrícula confirmada en esta pantalla', () => {
			const s = store();
			s.inicializar();
			s.confirmarMatricula('1234ABC');
			// el store de vehículos real guarda aquí la matrícula normalizada
			vehiculo.update((v) => ({ ...v, matricula: '1234ABC' }));
			s.inicializar();

			expect(s.state().verificacionVehiculo.estado).toBe('COINCIDE');
			expect(s.mostrarVerificacionVehiculo()).toBe(true);
		});

		it('oculta la tarjeta del seguro si los 5 dígitos se informan en "Conductores" después de la primera visita', () => {
			conductores.update((c) => ({
				...c,
				seguroAnterior: { ...c.seguroAnterior, seguroAnterior: true, aseguradoraId: '0001', siniestros: '0' }
			}));
			const s = store();
			s.inicializar();
			expect(s.mostrarVerificacionSeguro()).toBe(true);

			conductores.update((c) => ({ ...c, seguroAnterior: { ...c.seguroAnterior, digitosPoliza: '12345' } }));
			s.inicializar();

			expect(s.mostrarVerificacionSeguro()).toBe(false);
			expect(s.state().verificacionSeguro.estado).toBe('NO_REQUERIDA');
		});

		it('oculta la tarjeta del seguro si en "Conductores" se pasa a "sin seguro vigente"', () => {
			conductores.update((c) => ({ ...c, seguroAnterior: { ...c.seguroAnterior, seguroAnterior: true } }));
			const s = store();
			s.inicializar();
			expect(s.mostrarVerificacionSeguro()).toBe(true);

			conductores.update((c) => ({ ...c, seguroAnterior: { ...c.seguroAnterior, seguroAnterior: false } }));
			s.inicializar();

			expect(s.mostrarVerificacionSeguro()).toBe(false);
		});

		it('mantiene la tarjeta del seguro pendiente mientras siga siendo necesaria', () => {
			conductores.update((c) => ({ ...c, seguroAnterior: { ...c.seguroAnterior, seguroAnterior: true } }));
			const s = store();
			s.inicializar();
			s.reiniciarVerificacionSeguro();
			s.inicializar();

			expect(s.state().verificacionSeguro.estado).toBe('PENDIENTE');
			expect(s.mostrarVerificacionSeguro()).toBe(true);
		});

		it('conserva el banner verde de un seguro confirmado en esta pantalla', () => {
			conductores.update((c) => ({
				...c,
				seguroAnterior: { ...c.seguroAnterior, seguroAnterior: true, aseguradoraId: '0001', siniestros: '0' }
			}));
			// el store de conductores real guarda aquí aseguradora y dígitos
			actualizarSeguro.mockImplementation((seguroAnterior) => conductores.update((c) => ({ ...c, seguroAnterior })));

			const s = store();
			s.inicializar();
			s.confirmarSeguro('0001', '12345');
			s.inicializar();

			expect(s.state().verificacionSeguro.estado).toBe('COINCIDE');
			expect(s.mostrarVerificacionSeguro()).toBe(true);
		});
	});

	describe('confirmarMatricula', () => {
		it('si coincide, guarda la matrícula normalizada en el estado del vehículo', () => {
			const s = store();
			s.inicializar();
			s.confirmarMatricula('1234 abc');

			expect(s.state().verificacionVehiculo.estado).toBe('COINCIDE');
			expect(vehiculosUpdate).toHaveBeenCalledWith({ matricula: '1234ABC' });
			expect(s.verificacionesOk()).toBe(true);
		});

		it('si no coincide, informa los campos y no modifica el vehículo', () => {
			buscarPorMatricula.mockReturnValue(of(apiVehiculo('OTRA', '2018-01-01')));
			const s = store();
			s.inicializar();
			s.confirmarMatricula('1234ABC');

			expect(s.state().verificacionVehiculo.estado).toBe('NO_COINCIDE');
			expect(s.state().verificacionVehiculo.diferencias).toEqual(['marca', 'fechaPrimeraMatriculacion']);
			expect(vehiculosUpdate).not.toHaveBeenCalled();
			expect(s.verificacionesOk()).toBe(false);
		});

		it('una matrícula inválida o un error de red dejan la tarjeta en ERROR y avisan', () => {
			validar.mockReturnValue(of({ valida: false }));
			const s = store();
			s.inicializar();
			s.confirmarMatricula('xxx');
			expect(s.state().verificacionVehiculo.estado).toBe('ERROR');

			validar.mockReturnValue(throwError(() => new Error('boom')));
			s.confirmarMatricula('yyy');
			expect(s.state().verificacionVehiculo.estado).toBe('ERROR');
			expect(emit).toHaveBeenCalledTimes(2);
		});

		it('editar la matrícula invalida la confirmación anterior', () => {
			const s = store();
			s.inicializar();
			s.confirmarMatricula('1234ABC');
			s.reiniciarVerificacionVehiculo();
			expect(s.state().verificacionVehiculo.estado).toBe('PENDIENTE');
		});

		it('una confirmación anterior deja de valer si cambia la matrícula del vehículo', () => {
			const s = store();
			s.inicializar();
			s.confirmarMatricula('1234ABC');
			vehiculo.update((v) => ({ ...v, matricula: null }));
			s.inicializar();
			expect(s.state().verificacionVehiculo.estado).toBe('PENDIENTE');
		});
	});

	describe('confirmarSeguro', () => {
		beforeEach(() => {
			conductores.update((c) => ({
				...c,
				seguroAnterior: {
					...c.seguroAnterior,
					seguroAnterior: true,
					aseguradoraId: '0001',
					aniosAsegurado: '3',
					siniestros: '0'
				}
			}));
		});

		it('si coincide, guarda aseguradora y dígitos en el seguro anterior', () => {
			const s = store();
			s.inicializar();
			s.confirmarSeguro('0001', '12345');

			expect(consultar).toHaveBeenCalledWith('0001', '12345');
			expect(s.state().verificacionSeguro.estado).toBe('COINCIDE');
			expect(actualizarSeguro).toHaveBeenCalledWith(
				expect.objectContaining({ seguroAnterior: true, aseguradoraId: '0001', digitosPoliza: '12345' })
			);
		});

		it('con la simulación activa (PENDIENTE SISNET) la póliza siempre coincide', () => {
			consultar.mockReturnValue(of({ aniosCompania: '1', numeroSiniestros: '2' }));
			const s = store();
			s.inicializar();
			s.confirmarSeguro('0001', '12345');

			expect(s.state().verificacionSeguro.estado).toBe('COINCIDE');
		});

		it('sin la simulación, si no coincide informa los campos y bloquea', () => {
			TestBed.overrideProvider(POLIZA_VERIFICACION_SIMULADA, { useValue: false });
			consultar.mockReturnValue(of({ aniosCompania: '1', numeroSiniestros: '2' }));
			const s = store();
			s.inicializar();
			s.confirmarSeguro('0001', '12345');

			expect(s.state().verificacionSeguro.estado).toBe('NO_COINCIDE');
			expect(s.state().verificacionSeguro.diferencias).toEqual(['numeroSiniestros', 'aniosCompania']);
			expect(actualizarSeguro).not.toHaveBeenCalled();
			expect(s.verificacionesOk()).toBe(false);
		});

		it('ignora una confirmación sin aseguradora o sin 5 dígitos', () => {
			const s = store();
			s.inicializar();
			s.confirmarSeguro('', '12345');
			s.confirmarSeguro('0001', '123');
			expect(consultar).not.toHaveBeenCalled();
		});

		it('un error del servicio deja la tarjeta en ERROR', () => {
			consultar.mockReturnValue(throwError(() => new Error('boom')));
			const s = store();
			s.inicializar();
			s.confirmarSeguro('0001', '12345');
			expect(s.state().verificacionSeguro.estado).toBe('ERROR');
		});
	});

	describe('isComplete', () => {
		// El contacto del tomador vive en el cliente: la pantalla lo escribe en TuClienteStore.
		const completarTomador = () =>
			cliente.update((c) => ({
				...c,
				tomador: {
					...c.tomador,
					tratamiento: 'SR',
					correoElectronico: 'ana@example.com',
					telefono: { countryIso: 'ES', nationalNumber: '612345678', internationalNumber: '+34612345678' },
					idioma: 'ES'
				}
			}));

		it('no está completo antes de inicializar', () => {
			expect(store().isComplete()).toBe(false);
		});

		it('requiere verificaciones resueltas y datos de contacto del tomador', () => {
			vehiculo.update((v) => ({ ...v, matricula: '1234ABC' }));
			const s = store();
			s.inicializar();
			expect(s.isComplete()).toBe(false);

			completarTomador();
			expect(s.isComplete()).toBe(true);
		});

		it('un desajuste en la matrícula impide completar', () => {
			buscarPorMatricula.mockReturnValue(of(apiVehiculo('OTRA')));
			const s = store();
			s.inicializar();
			completarTomador();
			s.confirmarMatricula('1234ABC');
			expect(s.isComplete()).toBe(false);
		});

		it('clear restablece el estado inicial', () => {
			const s = store();
			s.inicializar();
			s.clear();
			expect(s.state().inicializado).toBe(false);
		});
	});

	describe('escritura limitada a lo que pide la pantalla', () => {
		it('los datos del tomador se escriben en el cliente, sin tocar su identidad', () => {
			const s = store();
			const antes = cliente().tomador;
			s.actualizarTomador({ tratamiento: 'SR', nombre: 'Ana', correoElectronico: 'ana@example.com' });

			expect(cliente().tomador).toMatchObject({
				tratamiento: 'SR',
				nombre: 'Ana',
				correoElectronico: 'ana@example.com'
			});
			expect(cliente().tomador.documento).toBe(antes.documento);
			expect(cliente().tomador.numeroDocumento).toBe(antes.numeroDocumento);
		});

		it('los datos de otra persona se delegan en el store de conductores, en su posición', () => {
			const s = store();
			s.actualizarPersona({ rol: 'conductorOcasional', index: 1 }, { nombre: 'Luis', mismaDireccionTomador: false });

			expect(actualizarPersonaContratacion).toHaveBeenCalledWith(
				{ rol: 'conductorOcasional', index: 1 },
				{ nombre: 'Luis', mismaDireccionTomador: false }
			);
		});
	});

	describe('restauración desde sesión', () => {
		it('ignora los campos de versiones anteriores del snapshot y completa la verificación', () => {
			const s = store();
			s.updateData({
				inicializado: true,
				tomador: { correoElectronico: 'viejo@example.com' },
				intervinientes: [],
				verificacionVehiculo: { estado: 'COINCIDE', diferencias: [], matricula: '1234ABC' }
			} as never);

			expect(s.state()).not.toHaveProperty('tomador');
			expect(s.state()).not.toHaveProperty('intervinientes');
			expect(s.state().inicializado).toBe(true);
			expect(s.state().verificacionVehiculo).toEqual({ estado: 'COINCIDE', diferencias: [], valorVerificado: '' });
		});
	});
});
