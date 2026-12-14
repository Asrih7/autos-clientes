import { NO_ERRORS_SCHEMA, importProvidersFrom } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule, TranslocoTestingOptions } from '@jsverse/transloco';
import { AuthSessionService, NotificationListenerService } from '@mnv-autos/core';
import { API_CONFIG_TOKEN } from '@mnv-autos/shared';
import { App } from './app';

const translocoOptions: TranslocoTestingOptions = {
	langs: { es: {}, en: {} },
	translocoConfig: { defaultLang: 'es' },
	preloadLangs: true
};

describe('App', () => {
	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [App],
			providers: [
				provideRouter([]),
				provideHttpClient(),
				provideHttpClientTesting(),
				{
					provide: API_CONFIG_TOKEN,
					useValue: {
						apiPaths: { login: '/login', autos: '/mnv-bff-autos-sb' },
						technicalCredentials: { usuario: 'test', password: 'test' }
					}
				},
				importProvidersFrom(
					TranslocoTestingModule.forRoot(translocoOptions)
				),
				{
					provide: NotificationListenerService,
					useValue: {}
				}
			],
			schemas: [NO_ERRORS_SCHEMA]
		}).compileComponents();
	});

	it('should create', () => {
		expect(() => TestBed.createComponent(App)).not.toThrow();
	});

	describe('session gate', () => {
		function render() {
			const fixture = TestBed.createComponent(App);
			fixture.detectChanges();
			return fixture;
		}

		it('does not render the router before the session is known', () => {
			const html: HTMLElement = render().nativeElement;

			expect(html.querySelector('router-outlet')).toBeNull();
			expect(html.querySelector('[data-testid="session-blocked"]')).toBeNull();
		});

		it('renders the router when the session is authenticated', () => {
			TestBed.inject(AuthSessionService).marcarAutenticada();

			const html: HTMLElement = render().nativeElement;

			expect(html.querySelector('router-outlet')).not.toBeNull();
			expect(html.querySelector('[data-testid="session-blocked"]')).toBeNull();
		});

		it('blocks the application with an informative notice when there is no valid session', () => {
			TestBed.inject(AuthSessionService).invalidar(new Error('Usuario o password inválido'));

			const html: HTMLElement = render().nativeElement;

			expect(html.querySelector('router-outlet')).toBeNull();
			expect(html.querySelector('[data-testid="session-blocked"]')).not.toBeNull();
			expect(html.querySelector('bal-button')).toBeNull();
		});
	});
});
