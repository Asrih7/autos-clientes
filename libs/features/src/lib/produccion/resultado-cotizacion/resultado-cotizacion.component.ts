import { Component, input, output } from '@angular/core';
import { BalButton, BalHeading, BalNotification } from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';

@Component({
	selector: 'lib-resultado-cotizacion',
	imports: [BalButton, BalHeading, BalNotification, TranslocoDirective],
	templateUrl: './resultado-cotizacion.component.html',
	styleUrl: './resultado-cotizacion.component.scss'
})
export class ResultadoCotizacionComponent {
	public readonly titulo = input.required<string>();
	public readonly numeroCotizacion = input.required<number>();
	public readonly mostrarListado = input(false);
	public readonly nuevoPresupuesto = output<void>();
	public readonly irListado = output<void>();
}
