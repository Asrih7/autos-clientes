import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ConfiguracionService, EmisionProcesoService } from '@mnv-autos-clientes/data';
import { AuthSessionService } from './auth-session.service';
import { CargaInicialService } from './carga-inicial.service';

describe('CargaInicialService', () => {
	const iniciarProceso = vi.fn();
	const cargarInicial = vi.fn();
	const marcarAutenticada = vi.fn();
	let isAuthenticated: ReturnType<typeof signal<boolean>>;

	beforeEach(() => {
		iniciarProceso.mockClear();
		cargarInicial.mockClear();
		isAuthenticated = signal(false);
		TestBed.configureTestingModule({
			providers: [
				{ provide: AuthSessionService, useValue: { isAuthenticated, marcarAutenticada } },
				{ provide: EmisionProcesoService, useValue: { iniciarProceso } },
				{ provide: ConfiguracionService, useValue: { cargarInicial } }
			]
		});
	});

	it('no llama al backend mientras no hay sesión', () => {
		TestBed.inject(CargaInicialService);
		TestBed.tick();

		expect(iniciarProceso).not.toHaveBeenCalled();
		expect(cargarInicial).not.toHaveBeenCalled();
	});

	it('lanza la carga inicial una sola vez cuando la sesión pasa a autenticada', () => {
		TestBed.inject(CargaInicialService);

		isAuthenticated.set(true);
		TestBed.tick();
		isAuthenticated.set(false);
		TestBed.tick();
		isAuthenticated.set(true);
		TestBed.tick();

		expect(iniciarProceso).toHaveBeenCalledTimes(1);
		expect(cargarInicial).toHaveBeenCalledTimes(1);
	});
});
