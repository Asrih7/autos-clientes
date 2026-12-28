import { effect, inject, Injectable } from '@angular/core';
import { DsToastService } from '@helvetia-design/angular';
import { NotificationBusService, NotificationPayload } from '@mnv-autos-clientes/shared';
import { TranslocoService } from '@jsverse/transloco';

@Injectable({
	providedIn: 'root'
})
export class NotificationListenerService {
	// Inyecciones de dependencias Core y de Terceros
	private readonly notificationBus = inject(NotificationBusService);
	private readonly toastService = inject(DsToastService);
	private readonly translocoService = inject(TranslocoService);

	constructor() {
		/**
		 * Hilo de escucha reactivo (Background Worker). 
		 * Reacciona de forma automática cada vez que `.incomingNotification$` emite un nuevo payload.
		 */
		effect(() => {
			const activeEvent = this.notificationBus.incomingNotification$();
			
			// Si no hay evento activo en el bus, detenemos la ejecución del ciclo actual
			if (!activeEvent) return;

			// 1. Resolvemos el texto final (Traducido o Literal)
			const resolvedMessageText = this.resolveMessageText(activeEvent);

			// 2. Disparamos la interfaz gráfica de Helvetia Toast
			this.renderToast(resolvedMessageText, activeEvent);
		});
	}

	/**
	 * Evalúa si el payload contiene una clave o un texto plano y extrae el string final.
	 */
	private resolveMessageText(event: NotificationPayload): string {
		return event.isTranslationKey
			? this.translocoService.translate(event.messageOrTranslationKey)
			: event.messageOrTranslationKey;
	}

	/**
	 * Configura y ejecuta la creación del Toast en la interfaz de usuario basándose 
	 * en la severidad y los requerimientos visuales definidos por Helvetia.
	 */
	private renderToast(messageText: string, event: NotificationPayload): void {
		const defaultSuccessInfoDuration = 4000;

		switch (event.severity) {
			case 'success':
				this.toastService.create({
					message: messageText,
					color: 'success',
					duration: event.displayDurationMs ?? defaultSuccessInfoDuration,
					heading: this.translocoService.translate('notifications.heading.success'),
					closable: true
				});
				break;

			case 'info':
				this.toastService.create({
					message: messageText,
					color: 'info',
					duration: event.displayDurationMs ?? defaultSuccessInfoDuration,
					heading: this.translocoService.translate('notifications.heading.info'),
					closable: true
				});
				break;

			case 'warning':
				this.toastService.create({
					message: messageText,
					color: 'warning',
					closable: true, // Advertencias requieren que el usuario las cierre manualmente
					duration: 0,
					heading: this.translocoService.translate('notifications.heading.warning')
				});
				break;

			case 'error':
				this.toastService.create({
					message: messageText,
					color: 'danger', // Mapeo de severidad 'error' al color corporativo 'danger'
					closable: true, // Errores críticos requieren confirmación visual (cierre manual)
					duration: 0,
					heading: this.translocoService.translate('notifications.heading.error')
				});
				break;
		}
	}
}
