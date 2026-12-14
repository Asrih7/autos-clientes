import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { AuthHttpService } from '../auth-http/auth-http.service';
import { AuthSessionService } from './auth-session.service';

const ACCESS = 'mnv_autos_auth_token';
const REFRESH = 'mnv_autos_refresh_token';

describe('AuthSessionService', () => {
	let login: ReturnType<typeof vi.fn>;
	let service: AuthSessionService;

	beforeEach(() => {
		sessionStorage.clear();
		login = vi.fn();
		TestBed.configureTestingModule({
			providers: [{ provide: AuthHttpService, useValue: { loginConAplicacionOrigen: login } }]
		});
		service = TestBed.inject(AuthSessionService);
		vi.spyOn(console, 'error').mockImplementation(() => undefined);
	});

	afterEach(() => {
		sessionStorage.clear();
		vi.restoreAllMocks();
	});

	it('starts with an unknown session', () => {
		expect(service.status()).toBe('unknown');
		expect(service.isAuthenticated()).toBe(false);
	});

	it('stores the tokens and authenticates when the login succeeds', async () => {
		login.mockReturnValue(of({ _embedded: { access_token: 'acc', refresh_token: 'ref' } }));

		await firstValueFrom(service.iniciarSesion());

		expect(service.isAuthenticated()).toBe(true);
		expect(service.error()).toBeNull();
		expect(sessionStorage.getItem(ACCESS)).toBe('acc');
		expect(sessionStorage.getItem(REFRESH)).toBe('ref');
	});

	it('blocks the session with the server message when the login is rejected (401)', async () => {
		login.mockReturnValue(
			throwError(
				() =>
					new HttpErrorResponse({
						status: 401,
						error: { _message: { description: 'Usuario o password inválido' } }
					})
			)
		);

		await firstValueFrom(service.iniciarSesion());

		expect(service.status()).toBe('unauthenticated');
		expect(service.isAuthenticated()).toBe(false);
		expect(service.error()).toBe('Usuario o password inválido');
		expect(sessionStorage.getItem(ACCESS)).toBeNull();
	});

	it('blocks the session when the response has no access token', async () => {
		login.mockReturnValue(of({ _embedded: {} }));

		await firstValueFrom(service.iniciarSesion());

		expect(service.status()).toBe('unauthenticated');
		expect(service.error()).toContain('token de acceso');
	});

	it('falls back to the HTTP status when the error body has no message', async () => {
		login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 502, statusText: 'Bad Gateway' })));

		await firstValueFrom(service.iniciarSesion());

		expect(service.error()).toBe('HTTP 502 Bad Gateway');
	});

	it('reports a missing connection when there is no response (status 0)', async () => {
		login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));

		await firstValueFrom(service.iniciarSesion());

		expect(service.error()).toBe('Sin conexión con el servidor');
	});

	it('recovers when a retry succeeds after a failure', async () => {
		login.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 401 })));
		await firstValueFrom(service.iniciarSesion());
		expect(service.isAuthenticated()).toBe(false);

		login.mockReturnValueOnce(of({ _embedded: { access_token: 'acc' } }));
		await firstValueFrom(service.iniciarSesion());

		expect(service.isAuthenticated()).toBe(true);
		expect(service.error()).toBeNull();
	});

	it('invalidar() drops the stored tokens', () => {
		sessionStorage.setItem(ACCESS, 'acc');
		sessionStorage.setItem(REFRESH, 'ref');

		service.invalidar(new Error('caducada'));

		expect(service.status()).toBe('unauthenticated');
		expect(service.error()).toBe('caducada');
		expect(sessionStorage.getItem(ACCESS)).toBeNull();
		expect(sessionStorage.getItem(REFRESH)).toBeNull();
	});
});
