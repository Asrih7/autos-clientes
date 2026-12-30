import { Component, inject } from '@angular/core';

import appInfo from '../assets/config/app-info.json';
import { RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { DsCard, DsCardContent, DsHeading, DsIcon, DsText } from '@helvetia-design/angular';
import { AuthSessionService, CargaInicialService, NotificationListenerService } from '@mnv-autos-clientes/core';

@Component({
	imports: [RouterOutlet, TranslocoDirective, DsCard, DsCardContent, DsHeading, DsIcon, DsText],
	selector: 'app-root',
	templateUrl: './app.html',
	styleUrl: './app.scss'
})
export class App {
	private readonly _ = inject(NotificationListenerService);
	// Al inyectarlo se registra la carga inicial, que sólo sale cuando hay sesión válida.
	private readonly __ = inject(CargaInicialService);
	protected readonly session = inject(AuthSessionService);
	appName = appInfo.name;
	version = appInfo.version;
}
