import { DsConfigService } from '@helvetia-design/angular';
import { DsConfigState, DsLanguage, onDsConfigChange } from '@helvetia-design/core';
import { TranslocoService } from '@jsverse/transloco';

export function initializeI18n(transloco: TranslocoService, dsConfig: DsConfigService) {
	return (): Promise<void> => {
		const activeLanguage = transloco.getActiveLang() as DsLanguage;
		const allowedLanguages = transloco.getAvailableLangs() as DsLanguage[];

		dsConfig.setLanguage(activeLanguage);
		dsConfig.setAllowedLanguages(allowedLanguages);

		onDsConfigChange((config: DsConfigState) => {
			const available = transloco.getAvailableLangs() as string[];
			if (transloco.getActiveLang() !== config.language && available.includes(config.language)) {
				transloco.setActiveLang(config.language);
			}
		});

		transloco.langChanges$.subscribe((value) => {
			dsConfig.setLanguage(value as DsLanguage);
		});

		return Promise.resolve();
	};
}
