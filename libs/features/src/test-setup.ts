import '@angular/compiler';
import '@analogjs/vitest-angular/setup-snapshots';
import './test-canvas-stub';
import { registerLocaleData } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import localeEs from '@angular/common/locales/es';
import { importProvidersFrom } from '@angular/core';
import { provideRouter } from '@angular/router';
import { setupTestBed } from '@analogjs/vitest-angular/setup-testbed';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { API_CONFIG_TOKEN, ApiConfig } from '@mnv-autos-clientes/shared';
import { GooglePlacesAutocompleteService } from '@mnv-autos-clientes/ui';

const testApiConfig: ApiConfig = {
	apiPaths: { login: '/login', autos: '/autos' },
	technicalCredentials: { usuario: 'test' }
};

registerLocaleData(localeEs, 'es-ES');

// Proveedores globales que necesitan casi todos los pasos (servicios HTTP, router y traducciones).
// Un spec puede sobrescribirlos en su propio TestBed.
setupTestBed({
	providers: [
		provideHttpClient(),
		provideHttpClientTesting(),
		provideRouter([]),
		{ provide: API_CONFIG_TOKEN, useValue: testApiConfig },
		// El servicio real carga el script de Google Maps, que nunca termina de cargar en jsdom.
		{
			provide: GooglePlacesAutocompleteService,
			useValue: { conectarAutocomplete: () => Promise.resolve(null), resolverDireccion: () => Promise.resolve(null) }
		},
		importProvidersFrom(
			TranslocoTestingModule.forRoot({
				langs: { es: {} },
				translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
				preloadLangs: true
			})
		)
	]
});

// El catalogo real tiene 250 prefijos y jsdom asigna los slots de ds-select de forma cuadratica:
// renderizar el selector tarda ~20 s por spec. Los specs de los pasos solo necesitan unos pocos paises.
vi.mock('@mnv-autos-clientes/shared', async (importOriginal) => {
	const original = await importOriginal<typeof import('@mnv-autos-clientes/shared')>();
	const paisesDePrueba = new Set(['ESP', 'FRA', 'PRT', 'DEU']);
	return {
		...original,
		PREFIJOS_TELEFONICOS: original.PREFIJOS_TELEFONICOS.filter((prefijo) => paisesDePrueba.has(prefijo.codigoPais))
	};
});
