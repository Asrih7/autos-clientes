import { effect, inject, Injectable, untracked } from '@angular/core';
import { ConfiguracionService, EmisionProcesoService } from '@mnv-autos-clientes/data';
import { AuthSessionService } from './auth-session.service';

/**
 * Lanza una única vez las llamadas iniciales al backend en cuanto hay sesión válida
 * (antes se hacían en ngOnInit sin comprobarlo). Se activa al inyectarlo desde el componente raíz.
 */
@Injectable({ providedIn: 'root' })
export class CargaInicialService {
	private readonly session = inject(AuthSessionService);
	private readonly emisionProcesoService = inject(EmisionProcesoService);
	private readonly configuracionService = inject(ConfiguracionService);

	private cargaInicialLanzada = false;

	constructor() {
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
