import {
	provideAppInitializer,
	inject,
	ApplicationConfig,
	provideBrowserGlobalErrorListeners,
	provideZonelessChangeDetection
} from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { appRoutes } from './app.routes';
import { environment } from '../environments/environment';
import { provideStoreConfigOnEnvironment } from '@archit-lib-helvetiang/core/ocp-config';
import { HeOCPSSOProvider } from '@archit-lib-helvetiang/core/ocp-sso';
import { BalConfigService, provideBaloiseDesignSystem } from '@baloise/ds-angular';
import { provideTransloco, TranslocoService } from '@jsverse/transloco';
import { TranslocoHttpLoader } from './i18n/transloco-loader';
import { initializeI18n } from './i18n/i18n.initialize';
import { API_CONFIG_TOKEN } from '@mnv-autos/shared';
import { authInterceptor, initializeAuthentication } from '@mnv-autos/core';

export const appConfig: ApplicationConfig = {
	providers: [
		provideZonelessChangeDetection(),
		provideBrowserGlobalErrorListeners(),
		provideRouter(appRoutes),
		provideHttpClient(withInterceptors([authInterceptor])),
		HeOCPSSOProvider(),
		provideStoreConfigOnEnvironment(environment),
		provideBaloiseDesignSystem({
			defaults: {
				region: 'CH',
				language: 'en'
			}
		}),
		provideTransloco({
			config: {
				availableLangs: ['es', 'en'],
				defaultLang: 'es',
				reRenderOnLangChange: true,
				prodMode: false
			},
			loader: TranslocoHttpLoader
		}),
		provideAppInitializer(() => initializeI18n(inject(TranslocoService), inject(BalConfigService))()),
		provideAppInitializer(() => initializeAuthentication()),
		{
			provide: API_CONFIG_TOKEN,
			useValue: environment
		}
	]
};
