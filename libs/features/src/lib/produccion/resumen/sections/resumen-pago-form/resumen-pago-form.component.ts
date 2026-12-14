import { Component, input } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
	BalCard,
	BalCardContent,
	BalCheckbox,
	BalContent,
	BalField,
	BalFieldControl,
	BalFieldLabel,
	BalHeading,
	BalIcon,
	BalInput,
	BalLabel,
	BalNotification,
	BalRadio,
	BalRadioGroup,
	BalStack
} from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';

export type RestoMetodoPago = 'DOMICILIACION' | 'TARJETA';
export type PrimerMetodoPago = 'TARJETA' | 'BIZUM' | 'OTROS';

export interface OpcionMetodoPago<TCodigo extends RestoMetodoPago | PrimerMetodoPago> {
	readonly codigo: TCodigo;
	readonly labelKey: string;
	readonly iconSvg: string;
}

@Component({
	selector: 'lib-resumen-pago-form',
	imports: [
		ReactiveFormsModule,
		BalCard,
		BalCardContent,
		BalHeading,
		BalField,
		BalFieldLabel,
		BalFieldControl,
		BalInput,
		BalCheckbox,
		BalStack,
		BalContent,
		BalIcon,
		BalRadioGroup,
		BalRadio,
		BalLabel,
		BalNotification,
		TranslocoDirective
	],
	templateUrl: './resumen-pago-form.component.html',
	styleUrl: './resumen-pago-form.component.scss'
})
export class ResumenPagoFormComponent {
	readonly form = input.required<FormGroup>();

	readonly opcionesResto = input.required<readonly OpcionMetodoPago<RestoMetodoPago>[]>();
	readonly opcionesPrimerPago = input.required<readonly OpcionMetodoPago<PrimerMetodoPago>[]>();
	readonly restoDomiciliado = input.required<boolean>();
	readonly mostrarPrimerPago = input.required<boolean>();
	readonly mostrarAvisoPago = input.required<boolean>();
}
