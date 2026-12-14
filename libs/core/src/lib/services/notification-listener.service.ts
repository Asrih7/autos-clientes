import { effect, inject, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { BalToastService } from '@baloise/ds-angular';
import { filter } from 'rxjs';
import { NotificationBusService, NotificationPayload } from '@mnv-autos/shared';
import { TranslocoService } from '@jsverse/transloco';

@Injectable({
	providedIn: 'root'
})
export class NotificationListenerService {
	// Inyecciones de dependencias Core y de Terceros
	private readonly notificationBus = inject(NotificationBusService);
	private readonly baloiseToastController = inject(BalToastService);
	private readonly translocoService = inject(TranslocoService);
	private readonly router = inject(Router);

	// Toasts de error activos: se cierran automáticamente al navegar a otra ruta
	private activeErrorToasts: Array<{ close(): Promise<void> }> = [];

	constructor() {
		this.router.events
			.pipe(
				filter((routerEvent) => routerEvent instanceof NavigationEnd),
				takeUntilDestroyed()
			)
			.subscribe(() => this.closeErrorToasts());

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

			// 2. Disparamos la interfaz gráfica de Baloise Toast
			this.renderBaloiseToast(resolvedMessageText, activeEvent);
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
	 * en la severidad y los requerimientos visuales definidos por Baloise.
	 */
	private renderBaloiseToast(messageText: string, event: NotificationPayload): void {
		const defaultSuccessInfoDuration = 4000;

		switch (event.severity) {
			case 'success':
				this.baloiseToastController.create({
					message: messageText,
					color: 'success',
					duration: event.displayDurationMs ?? defaultSuccessInfoDuration
				});
				break;

			case 'info':
				this.baloiseToastController.create({
					message: messageText,
					color: 'info',
					duration: event.displayDurationMs ?? defaultSuccessInfoDuration
				});
				break;

			case 'warning':
				this.baloiseToastController.create({
					message: messageText,
					color: 'warning',
					closable: true
				});
				break;

			case 'error':
				this.activeErrorToasts.push(
					this.baloiseToastController.create({
						message: messageText,
						color: 'danger',
						closable: true
					})
				);
				break;
		}
	}

	/**
	 * Cierra los toasts de error pendientes. Si el usuario ya cerró alguno a mano, el fallo se ignora.
	 */
	private closeErrorToasts(): void {
		const toasts = this.activeErrorToasts;
		this.activeErrorToasts = [];
		toasts.forEach((toast) => void Promise.resolve(toast.close()).catch(() => undefined));
	}
}
