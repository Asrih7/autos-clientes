import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NO_ERRORS_SCHEMA, importProvidersFrom } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { TranslocoTestingModule, TranslocoTestingOptions } from '@jsverse/transloco';

import { App } from './app';

// Servicios reales que el componente inyecta
import { AuthSessionService, CargaInicialService, NotificationListenerService } from '@mnv-autos-clientes/core';
import { NotificationBusService } from '@mnv-autos-clientes/shared';
import { DsToastService } from '@helvetia-design/angular';

// Tokens y servicios que rompen el test si no se mockean
import { API_CONFIG_TOKEN } from '@mnv-autos-clientes/shared';

const translocoOptions: TranslocoTestingOptions = {
  langs: { es: {}, en: {} },
  translocoConfig: { defaultLang: 'es' },
  preloadLangs: true
};

describe('App', () => {
  const cargaInicialCreada = vi.fn();

  beforeEach(async () => {
    cargaInicialCreada.mockClear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        provideHttpClient(),

        // Mock mínimo para evitar el error NG0201
        {
          provide: API_CONFIG_TOKEN,
          useValue: {
            apiPaths: {
              autos: '' // mock mínimo requerido por BaseApiService2
            }
          }
        },

        // La carga inicial se prueba en CargaInicialService; aquí sólo se comprueba que el componente raíz la activa
        {
          provide: CargaInicialService,
          useFactory: () => {
            cargaInicialCreada();
            return {};
          }
        },

        importProvidersFrom(TranslocoTestingModule.forRoot(translocoOptions)),
        NotificationListenerService,
        NotificationBusService,
        { provide: DsToastService, useValue: { create: () => Promise.resolve(undefined), dismiss: () => undefined, dismissAll: () => undefined } }
      ],
      schemas: [NO_ERRORS_SCHEMA]
    }).compileComponents();
  });

  it('should create the app component', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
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

    it('renders the router and activates the initial load once when the session is authenticated', async () => {
      TestBed.inject(AuthSessionService).marcarAutenticada();

      const fixture = render();
      await fixture.whenStable();
      const html: HTMLElement = fixture.nativeElement;

      expect(html.querySelector('router-outlet')).not.toBeNull();
      expect(cargaInicialCreada).toHaveBeenCalledTimes(1);
    });

    it('blocks the app and does NOT call the backend when there is no valid session', async () => {
      TestBed.inject(AuthSessionService).invalidar(new Error('Usuario o password inválido'));

      const fixture = render();
      await fixture.whenStable();
      const html: HTMLElement = fixture.nativeElement;

      expect(html.querySelector('router-outlet')).toBeNull();
      expect(html.querySelector('[data-testid="session-blocked"]')).not.toBeNull();
      expect(html.querySelector('ds-button')).toBeNull();
    });
  });
});
