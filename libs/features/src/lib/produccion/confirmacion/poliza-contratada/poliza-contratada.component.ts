import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { HttpClient } from '@angular/common/http';
import { BalButton, BalCheckbox, BalIcon, BalNotification, BalTag } from '@baloise/ds-angular';
import { balIconDownload } from '@baloise/ds-icons';
import { TranslocoDirective } from '@jsverse/transloco';
import { StreamIO } from '@mnv-autos/core';
import type { PolizaContratada } from '@mnv-autos/data';
import { TarjetaConfirmacionComponent } from '../tarjeta-confirmacion/tarjeta-confirmacion.component';

@Component({
	selector: 'lib-poliza-contratada',
	imports: [BalButton, BalCheckbox, BalIcon, BalNotification, BalTag, TarjetaConfirmacionComponent, TranslocoDirective],
	templateUrl: './poliza-contratada.component.html',
	styleUrl: './poliza-contratada.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush
})
export class PolizaContratadaComponent {
	private readonly document = inject(DOCUMENT);
	private readonly http = inject(HttpClient);
	private readonly destroyRef = inject(DestroyRef);

	public readonly poliza = input.required<PolizaContratada>();
	public readonly recibirDomicilio = input.required<boolean>();
	protected readonly iconoDescargar = balIconDownload;
	protected readonly descargando = signal(false);
	protected readonly errorDescarga = signal<'no_disponible' | 'fallo' | null>(null);
	protected readonly primaFormateada = computed(() =>
		new Intl.NumberFormat('es-ES', { style: 'currency', currency: this.poliza().moneda }).format(
			this.poliza().primaAnual
		)
	);

	protected descargarPoliza(): void {
		if (this.descargando()) return;

		const url = this.poliza().documentoPdfUrl;
		if (!url) {
			this.errorDescarga.set('no_disponible');
			return;
		}

		// El interceptor de autenticación añade el token a HttpClient: solo se usa con URLs del mismo origen.
		let destino: URL;
		try {
			destino = new URL(url, this.document.baseURI);
		} catch {
			this.errorDescarga.set('no_disponible');
			return;
		}
		if (destino.origin !== this.document.location?.origin) {
			this.errorDescarga.set('no_disponible');
			return;
		}

		this.errorDescarga.set(null);
		this.descargando.set(true);
		this.http
			.get(destino.href, { responseType: 'blob' })
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: (blob) => {
					const numeroSeguro = this.poliza().numeroPoliza.replace(/[^a-zA-Z0-9_-]/g, '-');
					try {
						StreamIO.downloadPdf(blob, `poliza-${numeroSeguro}.pdf`);
					} catch {
						this.errorDescarga.set('fallo');
					}
					this.descargando.set(false);
				},
				error: () => {
					this.errorDescarga.set('fallo');
					this.descargando.set(false);
				}
			});
	}
}
