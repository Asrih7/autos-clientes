import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_CONFIG_TOKEN } from '@mnv-autos-clientes/shared';
import { of, throwError } from 'rxjs';
import { AuthHttpService } from '../auth-http/auth-http.service';
import { AuthSessionService } from '../services/auth-session.service';
import { authInterceptor } from './auth.interceptor';

const TOKEN_KEY = 'mnv_autos_auth_token';

/** JWT sin firma válida pero con 'exp' futuro: el interceptor sólo decodifica el payload. */
function buildJwt(expSecondsFromNow: number): string {
	const base64Url = (value: object): string =>
		btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
	const exp = Math.floor(Date.now() / 1000) + expSecondsFromNow;
	return `${base64Url({ alg: 'none' })}.${base64Url({ exp, sub: 'test' })}.firma`;
}

describe('authInterceptor', () => {
	let http: HttpClient;
	let httpController: HttpTestingController;
	let session: AuthSessionService;
	let login: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		sessionStorage.clear();
		login = vi.fn();
		TestBed.configureTestingModule({
			providers: [
				provideHttpClient(withInterceptors([authInterceptor])),
				provideHttpClientTesting(),
				{
					provide: API_CONFIG_TOKEN,
					useValue: { apiPaths: { login: '/mnv-seguridad-sb/auth/login', autos: '/mnv-bff-autos-clientes-sb' } }
				},
				{ provide: AuthHttpService, useValue: { loginConAplicacionOrigen: login } }
			]
		});
		http = TestBed.inject(HttpClient);
		httpController = TestBed.inject(HttpTestingController);
		session = TestBed.inject(AuthSessionService);
		vi.spyOn(console, 'warn').mockImplementation(() => undefined);
	});

	afterEach(() => {
		httpController.verify();
		sessionStorage.clear();
		vi.restoreAllMocks();
	});

	it('sends the access token as Authorization and x-token (required by the BFF)', () => {
		const token = buildJwt(3600);
		sessionStorage.setItem(TOKEN_KEY, token);

		http.get('/mnv-bff-autos-clientes-sb/catalogo/marcas').subscribe();

		const request = httpController.expectOne('/mnv-bff-autos-clientes-sb/catalogo/marcas');
		expect(request.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
		expect(request.request.headers.get('x-token')).toBe(token);
		request.flush([]);
	});

	it('does not add any token header to the login request', () => {
		sessionStorage.setItem(TOKEN_KEY, buildJwt(3600));

		http.post('/mnv-seguridad-sb/auth/login', {}).subscribe();

		const request = httpController.expectOne('/mnv-seguridad-sb/auth/login');
		expect(request.request.headers.has('Authorization')).toBe(false);
		expect(request.request.headers.has('x-token')).toBe(false);
		request.flush({});
	});

	it('leaves the request untouched when there is no stored token', () => {
		http.get('/mnv-bff-autos-clientes-sb/catalogo/marcas').subscribe();

		const request = httpController.expectOne('/mnv-bff-autos-clientes-sb/catalogo/marcas');
		expect(request.request.headers.has('x-token')).toBe(false);
		request.flush([]);
	});

	describe('401 handling', () => {
		it('renews the token on a 401 and retries the request with it', () => {
			session.marcarAutenticada();
			sessionStorage.setItem(TOKEN_KEY, buildJwt(3600));
			const renewed = buildJwt(7200);
			login.mockReturnValue(of({ _embedded: { access_token: renewed } }));
			let result: unknown;

			http.get('/mnv-bff-autos-clientes-sb/catalogo/marcas').subscribe((value) => (result = value));
			httpController
				.expectOne('/mnv-bff-autos-clientes-sb/catalogo/marcas')
				.flush({ message: 'caducado' }, { status: 401, statusText: 'Unauthorized' });

			const retry = httpController.expectOne('/mnv-bff-autos-clientes-sb/catalogo/marcas');
			expect(retry.request.headers.get('x-token')).toBe(renewed);
			retry.flush(['ok']);

			expect(result).toEqual(['ok']);
			expect(session.isAuthenticated()).toBe(true);
		});

		it('blocks the session when the retry is a 401 again', () => {
			session.marcarAutenticada();
			sessionStorage.setItem(TOKEN_KEY, buildJwt(3600));
			login.mockReturnValue(of({ _embedded: { access_token: buildJwt(7200) } }));
			let failure: unknown;

			http.get('/mnv-bff-autos-clientes-sb/catalogo/marcas').subscribe({ error: (e) => (failure = e) });
			httpController
				.expectOne('/mnv-bff-autos-clientes-sb/catalogo/marcas')
				.flush(null, { status: 401, statusText: 'Unauthorized' });
			httpController
				.expectOne('/mnv-bff-autos-clientes-sb/catalogo/marcas')
				.flush(null, { status: 401, statusText: 'Unauthorized' });

			expect(failure).toBeDefined();
			expect(session.status()).toBe('unauthenticated');
			expect(sessionStorage.getItem(TOKEN_KEY)).toBeNull();
		});

		it('blocks the session when the renewal login is rejected', () => {
			session.marcarAutenticada();
			sessionStorage.setItem(TOKEN_KEY, buildJwt(3600));
			login.mockReturnValue(
				throwError(() => ({ status: 401, error: { _message: { description: 'Usuario o password inválido' } } }))
			);

			http.get('/mnv-bff-autos-clientes-sb/catalogo/marcas').subscribe({ error: () => undefined });
			httpController
				.expectOne('/mnv-bff-autos-clientes-sb/catalogo/marcas')
				.flush(null, { status: 401, statusText: 'Unauthorized' });

			expect(session.status()).toBe('unauthenticated');
		});

		it('also reacts to a 401 when there is no stored token', () => {
			session.marcarAutenticada();
			const renewed = buildJwt(7200);
			login.mockReturnValue(of({ _embedded: { access_token: renewed } }));
			let result: unknown;

			http.get('/mnv-bff-autos-clientes-sb/catalogo/marcas').subscribe((value) => (result = value));
			const first = httpController.expectOne('/mnv-bff-autos-clientes-sb/catalogo/marcas');
			expect(first.request.headers.has('x-token')).toBe(false);
			first.flush(null, { status: 401, statusText: 'Unauthorized' });

			const retry = httpController.expectOne('/mnv-bff-autos-clientes-sb/catalogo/marcas');
			expect(retry.request.headers.get('x-token')).toBe(renewed);
			retry.flush(['ok']);

			expect(result).toEqual(['ok']);
			expect(session.isAuthenticated()).toBe(true);
		});

		it('blocks the session on a 401 without token when the renewal cannot recover it', () => {
			session.marcarAutenticada();
			login.mockReturnValue(throwError(() => ({ status: 401 })));

			http.get('/mnv-bff-autos-clientes-sb/catalogo/marcas').subscribe({ error: () => undefined });
			httpController
				.expectOne('/mnv-bff-autos-clientes-sb/catalogo/marcas')
				.flush(null, { status: 401, statusText: 'Unauthorized' });

			expect(session.status()).toBe('unauthenticated');
		});

		it('keeps the session when the retried request fails with a non-auth error', () => {
			session.marcarAutenticada();
			sessionStorage.setItem(TOKEN_KEY, buildJwt(3600));
			login.mockReturnValue(of({ _embedded: { access_token: buildJwt(7200) } }));

			http.get('/mnv-bff-autos-clientes-sb/catalogo/marcas').subscribe({ error: () => undefined });
			httpController
				.expectOne('/mnv-bff-autos-clientes-sb/catalogo/marcas')
				.flush(null, { status: 401, statusText: 'Unauthorized' });
			httpController
				.expectOne('/mnv-bff-autos-clientes-sb/catalogo/marcas')
				.flush(null, { status: 500, statusText: 'Server Error' });

			expect(session.isAuthenticated()).toBe(true);
			expect(sessionStorage.getItem(TOKEN_KEY)).not.toBeNull();
		});
	});
});
