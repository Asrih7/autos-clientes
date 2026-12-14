import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import type { PaisDto } from '../dtos/pais.dto';
import { ClienteApiService } from '../services/api/cliente-api.service';
import { PaisesStore } from './paises.store';

describe('PaisesStore', () => {
	let store: PaisesStore;
	let requests: Subject<PaisDto[]>[];

	beforeEach(() => {
		requests = [];
		TestBed.configureTestingModule({
			providers: [
				{
					provide: ClienteApiService,
					useValue: {
						buscarPaises: () => {
							const request = new Subject<PaisDto[]>();
							requests.push(request);
							return request.asObservable();
						}
					}
				}
			]
		});
		store = TestBed.inject(PaisesStore);
	});

	it('carga una vez y transforma código y descripción en opciones', () => {
		store.cargarPaises();
		store.cargarPaises();
		expect(requests).toHaveLength(1);
		expect(store.loading()).toBe(true);

		requests[0].next([
			{ codigo: 'AF', descripcion: 'AFGANISTAN' },
			{ codigo: 'ES', descripcion: 'ESPAÑA' }
		]);
		requests[0].complete();
		expect(store.options()).toEqual([
			{ value: 'AF', label: 'AFGANISTAN' },
			{ value: 'ES', label: 'ESPAÑA' }
		]);
		expect(store.loading()).toBe(false);
		expect(store.error()).toBe(false);

		store.cargarPaises();
		expect(requests).toHaveLength(1);
	});

	it('permite reintentar tras un fallo sin añadir países simulados', () => {
		store.cargarPaises();
		requests[0].error(new Error('network'));
		expect(store.options()).toEqual([]);
		expect(store.error()).toBe(true);

		store.cargarPaises();
		expect(requests).toHaveLength(2);
		expect(store.error()).toBe(false);
		requests[1].next([{ codigo: 'DE', descripcion: 'ALEMANIA' }]);
		expect(store.options()).toEqual([{ value: 'DE', label: 'ALEMANIA' }]);
	});

	it('permite reintentar tras una respuesta vacía', () => {
		store.cargarPaises();
		requests[0].next([]);
		expect(store.options()).toEqual([]);
		expect(store.error()).toBe(true);

		store.cargarPaises();
		expect(requests).toHaveLength(2);
	});
});
