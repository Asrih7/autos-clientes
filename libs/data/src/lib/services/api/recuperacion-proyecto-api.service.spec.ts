import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_CONFIG_TOKEN } from '@mnv-autos/shared';
import { ProyectoRecuperadoDto } from '../../dtos/proyecto-recuperado.dto';
import { ProyectoGuardado } from '../../models/recuperacion-proyectos-view.model';
import { crearCatalogoRecuperacionMock } from '../../mocks/recuperacion-proyectos.mock';
import { RecuperacionProyectoApiService } from './recuperacion-proyecto-api.service';

describe('RecuperacionProyectoApiService', () => {
	let service: RecuperacionProyectoApiService;
	let httpController: HttpTestingController;

	beforeEach(() => {
		TestBed.configureTestingModule({
			providers: [
				provideHttpClient(),
				provideHttpClientTesting(),
				{ provide: API_CONFIG_TOKEN, useValue: { apiPaths: { autos: '/mnv-bff-autos-sb' } } }
			]
		});
		service = TestBed.inject(RecuperacionProyectoApiService);
		httpController = TestBed.inject(HttpTestingController);
	});

	afterEach(() => httpController.verify());

	it('devuelve el detalle de cada proyecto del listado sin realizar peticiones HTTP', () => {
		let listado: readonly ProyectoGuardado[] = [];
		service.obtenerListadoProyectos().subscribe((proyectos) => (listado = proyectos));
		expect(listado).toHaveLength(14);

		for (const proyecto of listado) {
			let detalle: ProyectoRecuperadoDto | undefined;
			service.obtenerProyectoGuardado(proyecto.numero).subscribe((valor) => (detalle = valor));
			expect(detalle?.salidaPrecio.datosCotizacion.numeroCotizacion).toBe(Number(proyecto.numero));
		}
		httpController.expectNone(() => true);
	});

	it('devuelve error para un número desconocido en modo mock sin consultar el backend', () => {
		let error: unknown;
		service.obtenerProyectoGuardado('999999').subscribe({ error: (valor: unknown) => (error = valor) });
		expect(error).toBeInstanceOf(Error);
		if (!(error instanceof Error)) throw new Error('Se esperaba un error de proyecto mock');
		expect(error.message).toContain('999999');
		httpController.expectNone(() => true);
	});

	it('conserva la petición real de recuperación cuando useMock es false', () => {
		const esperado = crearCatalogoRecuperacionMock()[0].detalle;
		let respuesta: ProyectoRecuperadoDto | undefined;
		service.obtenerProyectoGuardado('123456', false).subscribe((valor) => (respuesta = valor));

		const peticion = httpController.expectOne('/mnv-bff-autos-sb/emision/cotizar?idCotizacion=123456');
		expect(peticion.request.method).toBe('GET');
		expect(peticion.request.headers.get('lineaNegocio')).toBe('AU02');
		peticion.flush(esperado);
		expect(respuesta).toEqual(esperado);
	});

	it('conserva la petición real del listado y su filtro cuando useMock es false', () => {
		const esperado = [crearCatalogoRecuperacionMock()[0].listado];
		let respuesta: readonly ProyectoGuardado[] | undefined;
		service.obtenerListadoProyectos('prueba', false).subscribe((valor) => (respuesta = valor));

		const peticion = httpController.expectOne('/mnv-bff-autos-sb/emision/proyectos/buscar?buscar=prueba');
		expect(peticion.request.method).toBe('GET');
		expect(peticion.request.headers.get('lineaNegocio')).toBe('AU02');
		peticion.flush(esperado);
		expect(respuesta).toEqual(esperado);
	});
});
