import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_CONFIG_TOKEN } from '@mnv-autos/shared';
import { ApiVehiculoResponse } from '../dtos/busqueda-vehiculo.dto';
import { VehiculosSelectionStore } from './vehiculo-selection.store';

const VALIDATION_URL = '/mnv-bff-autos-sb/vehiculo/validar-matricula';
const LOOKUP_URL = '/mnv-bff-autos-sb/vehiculo/busqueda';

describe('VehiculosSelectionStore - matrícula', () => {
	let store: VehiculosSelectionStore;
	let httpController: HttpTestingController;

	beforeEach(() => {
		TestBed.configureTestingModule({
			providers: [
				provideHttpClient(),
				provideHttpClientTesting(),
				{
					provide: API_CONFIG_TOKEN,
					useValue: {
						apiPaths: {
							login: '/login',
							autos: '/mnv-bff-autos-sb'
						},
						technicalCredentials: { usuario: 'test' }
					}
				}
			]
		});
		store = TestBed.inject(VehiculosSelectionStore);
		httpController = TestBed.inject(HttpTestingController);
	});

	afterEach(() => httpController.verify());

	it.each(['9646-FFX', '9646-ffx'])('searches and stores the normalized plate for %s', (entered) => {
		store.onMatriculaChanged(entered);
		store.buscarPorMatriculaOBastidor('MATRICULA', entered);

		const validation = httpController.expectOne((request) => request.url === VALIDATION_URL);
		expect(validation.request.method).toBe('GET');
		expect(validation.request.headers.get('matricula')).toBe(entered);
		expect(validation.request.params.get('matricula')).toBeNull();
		expect(validation.request.params.get('codigoPais')).toBe('ES');
		expect(validation.request.params.get('matriculaPersonalizada')).toBe('');
		expect(validation.request.headers.get('Content-Type')).toBe('application/json; charset=UTF-8');
		expect(store.isSearching()).toBe(true);

		validation.flush({ valida: true, tipoMatricula: 'EUROPEA', matriculaNormalizada: '9646FFX' });

		const lookup = httpController.expectOne((request) => request.url === LOOKUP_URL);
		expect(lookup.request.params.get('matricula')).toBe('9646FFX');
		expect(store.matriculaEntrada()).toBe('9646FFX');
		lookup.flush(vehiculoEncontrado());

		expect(store.state().matricula).toBe('9646FFX');
		expect(store.state().versionesDisponibles).toHaveLength(1);
		expect(store.isSearching()).toBe(false);
	});

	it('blocks the vehicle lookup for an invalid plate', () => {
		store.onMatriculaChanged('NO-VALIDA');
		store.buscarPorMatriculaOBastidor('MATRICULA', 'NO-VALIDA');
		httpController.expectOne((request) => request.url === VALIDATION_URL).flush({ valida: false });

		httpController.expectNone((request) => request.url === LOOKUP_URL);
		expect(store.matriculaValidationError()).toBe('matricula_invalid_message');
		expect(store.state().matricula).toBeNull();
		expect(store.isSearching()).toBe(false);
	});

	it('blocks the lookup when a valid response has no normalized plate', () => {
		store.buscarPorMatriculaOBastidor('MATRICULA', '9646-FFX');
		httpController.expectOne((request) => request.url === VALIDATION_URL).flush({ valida: true });

		httpController.expectNone((request) => request.url === LOOKUP_URL);
		expect(store.matriculaValidationError()).toBe('matricula_validation_error');
		expect(store.isSearching()).toBe(false);
	});

	it('blocks the lookup when validation fails and allows a retry', () => {
		store.buscarPorMatriculaOBastidor('MATRICULA', '9646-FFX');
		httpController
			.expectOne((request) => request.url === VALIDATION_URL)
			.flush('', {
				status: 500,
				statusText: 'Server Error'
			});

		expect(store.matriculaValidationError()).toBe('matricula_validation_error');
		httpController.expectNone((request) => request.url === LOOKUP_URL);
		store.buscarPorMatriculaOBastidor('MATRICULA', '9646-FFX');
		const retry = httpController.expectOne((request) => request.url === VALIDATION_URL);
		expect(retry.request.method).toBe('GET');
		retry.flush({ body: { validaMatricula: { valida: false } } });
	});

	it('cancels an outdated validation after the plate changes', () => {
		store.buscarPorMatriculaOBastidor('MATRICULA', '1111AAA');
		const first = httpController.expectOne((request) => request.url === VALIDATION_URL);
		store.onMatriculaChanged('2222BBB');
		expect(first.cancelled).toBe(true);
		expect(store.isSearching()).toBe(false);

		store.buscarPorMatriculaOBastidor('MATRICULA', '2222BBB');
		const second = httpController.expectOne((request) => request.url === VALIDATION_URL);
		expect(second.request.headers.get('matricula')).toBe('2222BBB');
		second.flush({ body: { validaMatricula: { valida: false } } });
		expect(store.matriculaValidationError()).toBe('matricula_invalid_message');
	});

	it('cancels an outdated vehicle lookup after the plate changes', () => {
		store.buscarPorMatriculaOBastidor('MATRICULA', '9646-FFX');
		httpController
			.expectOne((request) => request.url === VALIDATION_URL)
			.flush({
				body: { validaMatricula: { valida: true, matriculaNormalizada: '9646FFX' } }
			});
		const lookup = httpController.expectOne((request) => request.url === LOOKUP_URL);

		store.onMatriculaChanged('2222BBB');
		expect(lookup.cancelled).toBe(true);
		expect(store.state().matricula).toBeNull();
		expect(store.state().versionesDisponibles).toEqual([]);
		expect(store.isSearching()).toBe(false);
	});

	it('uses the normalized plate as the cache key after validation', () => {
		store.buscarPorMatriculaOBastidor('MATRICULA', '9646-FFX');
		httpController
			.expectOne((request) => request.url === VALIDATION_URL)
			.flush({
				body: { validaMatricula: { valida: true, matriculaNormalizada: '9646FFX' } }
			});
		httpController.expectOne((request) => request.url === LOOKUP_URL).flush(vehiculoEncontrado());

		store.buscarPorMatriculaOBastidor('MATRICULA', '9646FFX');
		httpController
			.expectOne((request) => request.url === VALIDATION_URL)
			.flush({
				body: { validaMatricula: { valida: true, matriculaNormalizada: '9646FFX' } }
			});
		httpController.expectNone((request) => request.url === LOOKUP_URL);
		expect(store.state().matricula).toBe('9646FFX');
	});

	it('invalidates the previous vehicle when the normalized plate is edited', () => {
		store.buscarPorMatriculaOBastidor('MATRICULA', '9646-FFX');
		httpController
			.expectOne((request) => request.url === VALIDATION_URL)
			.flush({
				body: { validaMatricula: { valida: true, matriculaNormalizada: '9646FFX' } }
			});
		httpController.expectOne((request) => request.url === LOOKUP_URL).flush(vehiculoEncontrado());
		expect(store.state().versionesDisponibles).toHaveLength(1);

		store.onMatriculaChanged('2222BBB');
		expect(store.state().matricula).toBeNull();
		expect(store.state().versionesDisponibles).toEqual([]);
		expect(store.matriculaEntrada()).toBe('2222BBB');
		expect(store.isComplete()).toBe(false);
	});

	it('keeps the VIN lookup independent from plate validation', () => {
		store.buscarPorMatriculaOBastidor('BASTIDOR', 'vin123');
		httpController.expectNone((request) => request.url === VALIDATION_URL);
		const lookup = httpController.expectOne((request) => request.url === LOOKUP_URL);
		expect(lookup.request.params.get('bastidor')).toBe('vin123');
		lookup.flush(vehiculoEncontrado());
		expect(store.state().bastidor).toBe('VIN123');
	});
});

function vehiculoEncontrado(): ApiVehiculoResponse {
	return {
		versionMasContratada: 0,
		codigoActividad: '1',
		fechaPrimeraMatriculacion: '01/06/2006',
		versiones: [
			{
				version: { id: '1', nombre: 'Versión' },
				clasificacion: { categoriaVehiculo: '1', tipoVehiculo: '1', claseVehiculo: '1' },
				marca: { id: '1', nombre: 'Marca' },
				modelo: { id: '2', nombre: 'Modelo' },
				caracteristicas: { numeroPuertas: '4', numeroPlazas: '5', medidaNeumaticos: '' },
				motorizacion: {
					combustible: 'G',
					cilindradaCc: '1000',
					potenciaCv: '80',
					potenciaKw: '60',
					velocidadMaxima: ''
				},
				comercial: { precioOficial: '', precioVentaPublico: '', anioLanzamiento: 2006 },
				origen: ''
			}
		]
	};
}
