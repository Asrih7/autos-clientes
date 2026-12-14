import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { BalButton, BalIcon, BalModalService } from '@baloise/ds-angular';
import { balIconDownload } from '@baloise/ds-icons';
import { TranslocoDirective } from '@jsverse/transloco';
import { DescargarPresupuestoModalComponent } from '../descargar-presupuesto-modal/descargar-presupuesto-modal.component';
import { TarjetaConfirmacionComponent } from '../../confirmacion/tarjeta-confirmacion/tarjeta-confirmacion.component';

@Component({
	selector: 'lib-proyecto-guardado',
	imports: [DatePipe, BalButton, BalIcon, TarjetaConfirmacionComponent, TranslocoDirective],
	templateUrl: './proyecto-guardado.component.html',
	styleUrl: './proyecto-guardado.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush
})
export class ProyectoGuardadoComponent {
	private readonly modalService = inject(BalModalService);

	public readonly numeroCotizacion = input.required<number>();
	public readonly cliente = input.required<string>();
	public readonly fechaGuardado = input.required<Date>();
	public readonly inicio = output<void>();
	public readonly irProyectos = output<void>();

	protected readonly iconoDescargar = balIconDownload;

	protected async abrirModal(): Promise<void> {
		const modal = await this.modalService.create({
			component: DescargarPresupuestoModalComponent,
			backdropDismiss: false,
			modalWidth: 420
		});
		await modal.present();
	}
}
