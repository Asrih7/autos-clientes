import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';

import { NotificationListenerService } from './notification-listener.service';

describe('NotificationListenerService', () => {
	let service: NotificationListenerService;

	beforeEach(() => {
		TestBed.configureTestingModule({
			imports: [
				TranslocoTestingModule.forRoot({
					langs: { es: {} },
					translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
					preloadLangs: true
				})
			]
		});
		service = TestBed.inject(NotificationListenerService);
	});

	it('should be created', () => {
		expect(service).toBeTruthy();
	});
});
