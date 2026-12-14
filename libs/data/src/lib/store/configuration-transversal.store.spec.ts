import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_CONFIG_TOKEN } from '@mnv-autos/shared';
import { ConfiguracionTransversalStore } from './configuration-transversal.store';

describe('ConfiguracionTransversalStore', () => {
	let httpController: HttpTestingController;

	beforeEach(() => {
		sessionStorage.clear();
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
		httpController = TestBed.inject(HttpTestingController);
	});

	afterEach(() => {
		httpController.verify();
		sessionStorage.clear();
	});

	it('initializes one process and keeps its identifier', () => {
		const store = TestBed.inject(ConfiguracionTransversalStore);
		store.inicializarConfiguracionGlobal();

		flushBootstrap(httpController, 287641);

		expect(store.datosConfiguracionTransversal()?.identificadorEmision).toBe('287641');
	});

	it('restores the existing session without creating another process', () => {
		sessionStorage.setItem(
			'MNV_AUTOS_TRANSVERSAL_CONFIG',
			JSON.stringify({
				campos: [],
				productos: { urlAyuda: '', segmento: [], productoTecnico: [] },
				identificadorEmision: '287641'
			})
		);

		const store = TestBed.inject(ConfiguracionTransversalStore);

		expect(store.datosConfiguracionTransversal()?.identificadorEmision).toBe('287641');
		httpController.expectNone('/mnv-bff-autos-sb/emision/iniciar-proceso');
	});

	it('starts a new process when a new budget is requested', () => {
		const store = TestBed.inject(ConfiguracionTransversalStore);
		flushBootstrap(httpController, 287641);

		store.restart();
		flushBootstrap(httpController, 287642);

		expect(store.datosConfiguracionTransversal()?.identificadorEmision).toBe('287642');
	});
});

function flushBootstrap(httpController: HttpTestingController, identificador: number): void {
	httpController.expectOne('/mnv-bff-autos-sb/configuracion/campos').flush([]);
	httpController
		.expectOne('/mnv-bff-autos-sb/configuracion/productos')
		.flush({ urlAyuda: '', segmento: [], productoTecnico: [] });
	httpController
		.expectOne('/mnv-bff-autos-sb/emision/iniciar-proceso')
		.flush({ identificador, tarea: String(identificador) });
}
