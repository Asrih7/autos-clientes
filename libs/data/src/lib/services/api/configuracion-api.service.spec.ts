import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_CONFIG_TOKEN } from '@mnv-autos/shared';
import { ConfiguracionApiService } from './configuracion-api.service';

describe('ConfiguracionApiService', () => {
	let service: ConfiguracionApiService;
	let httpController: HttpTestingController;

	beforeEach(() => {
		TestBed.configureTestingModule({
			providers: [
				provideHttpClient(),
				provideHttpClientTesting(),
				{
					provide: API_CONFIG_TOKEN,
					useValue: {
						apiPaths: { login: '/login', autos: '/mnv-bff-autos-sb' },
						technicalCredentials: { usuario: 'test' }
					}
				}
			]
		});
		service = TestBed.inject(ConfiguracionApiService);
		httpController = TestBed.inject(HttpTestingController);
	});

	afterEach(() => httpController.verify());

	it('starts the process through the Autos gateway', () => {
		let response: unknown;
		service.iniciarProceso('323232').subscribe((value) => {
			response = value;
		});

		const request = httpController.expectOne('/mnv-bff-autos-sb/emision/iniciar-proceso');
		expect(request.request.method).toBe('GET');
		expect(request.request.headers.get('lineaNegocio')).toBe('AU02');
		expect(request.request.headers.get('codigoMediador')).toBe('323232');
		expect(request.request.headers.has('Authorization')).toBe(false);
		expect(request.request.params.keys()).toEqual([]);

		request.flush({ identificador: 287641, tarea: '11758321' });
		expect(response).toEqual({ identificador: 287641, tarea: '11758321' });
	});
});
