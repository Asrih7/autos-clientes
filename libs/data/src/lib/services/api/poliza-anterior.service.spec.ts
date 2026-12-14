import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_CONFIG_TOKEN } from '@mnv-autos/shared';
import { firstValueFrom } from 'rxjs';
import { mapToPolizaAnteriorDomain } from '../../mappers/poliza-anterior.mapper';
import {
	POLIZA_ANTERIOR_LOOKUP,
	POLIZA_ANTERIOR_MOCK,
	PolizaAnteriorApiService,
	PolizaAnteriorStubService
} from './poliza-anterior.service';

describe('póliza anterior', () => {
	beforeEach(() => {
		TestBed.configureTestingModule({
			providers: [
				provideHttpClient(),
				provideHttpClientTesting(),
				{ provide: API_CONFIG_TOKEN, useValue: { apiPaths: { autos: '/mnv-bff-autos-sb' } } }
			]
		});
	});

	it('el mapper normaliza a texto y tolera datos ausentes', () => {
		expect(mapToPolizaAnteriorDomain({ aniosCompania: 3 as never, numeroSiniestros: '1' })).toEqual({
			aniosCompania: '3',
			numeroSiniestros: '1'
		});
		expect(mapToPolizaAnteriorDomain(undefined as never)).toEqual({ aniosCompania: '', numeroSiniestros: '' });
	});

	it('por defecto se inyecta el stub hasta que exista el endpoint de Sisnet', async () => {
		const lookup = TestBed.inject(POLIZA_ANTERIOR_LOOKUP);
		expect(lookup).toBeInstanceOf(PolizaAnteriorStubService);
		expect(await firstValueFrom(lookup.consultar('0001', '12345'))).toEqual(
			mapToPolizaAnteriorDomain(POLIZA_ANTERIOR_MOCK)
		);
	});

	it('el servicio real está preparado: GET con compañía y dígitos', () => {
		const http = TestBed.inject(HttpTestingController);
		const service = TestBed.inject(PolizaAnteriorApiService);
		let resultado: unknown;
		service.consultar('0001', '12345').subscribe((r) => (resultado = r));

		const req = http.expectOne((r) => r.url === '/mnv-bff-autos-sb/poliza/anterior');
		expect(req.request.method).toBe('GET');
		expect(req.request.params.get('codigoCompania')).toBe('0001');
		expect(req.request.params.get('ultimosDigitos')).toBe('12345');
		req.flush({ aniosCompania: '2', numeroSiniestros: '1' });

		expect(resultado).toEqual({ aniosCompania: '2', numeroSiniestros: '1' });
		http.verify();
	});
});
