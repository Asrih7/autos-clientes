import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_CONFIG_TOKEN } from '@mnv-autos/shared';
import { ClienteApiService } from './cliente-api.service';

describe('ClienteApiService.buscarPaises', () => {
	let service: ClienteApiService;
	let httpController: HttpTestingController;

	beforeEach(() => {
		TestBed.configureTestingModule({
			providers: [
				provideHttpClient(),
				provideHttpClientTesting(),
				{ provide: API_CONFIG_TOKEN, useValue: { apiPaths: { autos: '/mnv-bff-autos-sb' } } }
			]
		});
		service = TestBed.inject(ClienteApiService);
		httpController = TestBed.inject(HttpTestingController);
	});

	afterEach(() => httpController.verify());

	it('envía el POST de Swagger y devuelve el array de países', () => {
		let response: unknown;
		service.buscarPaises().subscribe((value) => (response = value));

		const request = httpController.expectOne('/mnv-bff-autos-sb/clientes/buscarPais');
		expect(request.request.method).toBe('POST');
		expect(request.request.body).toEqual({ usuario: '', aplicacion: '', descripcionPais: '%' });
		expect(request.request.params.keys()).toEqual([]);

		const paises = [
			{ codigo: 'AF', descripcion: 'AFGANISTAN' },
			{ codigo: 'ES', descripcion: 'ESPAÑA' }
		];
		request.flush(paises);
		expect(response).toEqual(paises);
	});
});
