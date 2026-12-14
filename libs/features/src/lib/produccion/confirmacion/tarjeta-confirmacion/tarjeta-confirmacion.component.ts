import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { BalCard, BalCardContent, BalHeading, BalIcon, BalNotification } from '@baloise/ds-angular';
import { balIconCheck } from '@baloise/ds-icons';

@Component({
	selector: 'lib-tarjeta-confirmacion',
	imports: [BalCard, BalCardContent, BalHeading, BalIcon, BalNotification],
	templateUrl: './tarjeta-confirmacion.component.html',
	styleUrl: './tarjeta-confirmacion.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush
})
export class TarjetaConfirmacionComponent {
	public readonly titulo = input.required<string>();
	public readonly referenciaLabel = input.required<string>();
	public readonly referencia = input.required<string | number>();
	protected readonly iconoCheck = balIconCheck;
}
