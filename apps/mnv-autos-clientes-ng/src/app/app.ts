import { Component, effect, inject, untracked } from '@angular/core';

import appInfo from '../assets/config/app-info.json';
import { RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { BalCard, BalCardContent, BalHeading, BalIcon, BalText } from '@baloise/ds-angular';
import { balIconAlertTriangle } from '@baloise/ds-icons';
import { AuthSessionService, NotificationListenerService } from '@mnv-autos-clientes/core';
import { ConfiguracionService, EmisionProcesoService } from '@mnv-autos-clientes/data';

@Component({
	imports: [RouterOutlet, TranslocoDirective, BalCard, BalCardContent, BalHeading, BalIcon, BalText],
	selector: 'app-root',
	templateUrl: './app.html',
	styleUrl: './app.scss'
})
export class App {
	private readonly _ = inject(NotificationListenerService);
	private readonly emisionProcesoService = inject(EmisionProcesoService);
	private readonly configuracionService = inject(ConfiguracionService);
	protected readonly session = inject(AuthSessionService);
	protected readonly iconoAviso = balIconAlertTriangle;
	appName = appInfo.name;
	version = appInfo.version;

	private cargaInicialLanzada = false;

	constructor() {
		// Las llamadas iniciales sólo salen cuando hay sesión válida (antes se hacían en ngOnInit sin comprobarlo).
		effect(() => {
			if (this.session.isAuthenticated() && !this.cargaInicialLanzada) {
				this.cargaInicialLanzada = true;
				untracked(() => {
					this.emisionProcesoService.iniciarProceso();
					this.configuracionService.cargarInicial();
				});
			}
		});
	}
}
