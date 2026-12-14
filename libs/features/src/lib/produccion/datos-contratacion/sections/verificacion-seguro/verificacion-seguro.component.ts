import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import {
	BalButton,
	BalField,
	BalFieldControl,
	BalFieldLabel,
	BalIcon,
	BalInput,
	BalNotification,
	BalSelect,
	BalSelectOption
} from '@baloise/ds-angular';
import { balBrandIconBlogPurple } from '@baloise/ds-brand-icons';
import { balIconInfoCircle } from '@baloise/ds-icons';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { DIGITOS_POLIZA_PATTERN } from '@mnv-autos/data';
import type { VerificacionSeguroState } from '@mnv-autos/data';
import type { DropdownOption } from '@mnv-autos/shared';
import { CardAccordionComponent } from '@mnv-autos/ui';

export interface SeguroEditado {
	aseguradoraId: string;
	digitosPoliza: string;
}

@Component({
	selector: 'lib-verificacion-seguro',
	imports: [
		TranslocoDirective,
		CardAccordionComponent,
		BalButton,
		BalField,
		BalFieldControl,
		BalFieldLabel,
		BalIcon,
		BalInput,
		BalNotification,
		BalSelect,
		BalSelectOption
	],
	templateUrl: './verificacion-seguro.component.html'
})
export class VerificacionSeguroComponent {
	private readonly transloco = inject(TranslocoService);

	readonly verificacion = input.required<VerificacionSeguroState>();
	/** Aseguradora y dígitos de la póliza que ya constan en el seguro anterior. */
	readonly aseguradoraId = input<string>('');
	readonly digitosPoliza = input<string>('');
	readonly aseguradoras = input<readonly DropdownOption[]>([]);

	/** El usuario ha modificado el dato a verificar: el resultado anterior deja de ser válido. */
	readonly seguroEditado = output<void>();
	readonly confirmar = output<SeguroEditado>();

	/** Lo que se está escribiendo; solo pasa al seguro anterior cuando la verificación coincide. */
	protected readonly aseguradoraBorrador = linkedSignal(() => this.aseguradoraId());
	protected readonly digitosBorrador = linkedSignal(() => this.digitosPoliza());

	protected readonly iconoSeguro = balBrandIconBlogPurple;
	protected readonly iconoInfo = balIconInfoCircle;

	protected readonly verificando = computed(() => this.verificacion().estado === 'VERIFICANDO');
	protected readonly puedeConfirmar = computed(
		() => !!this.aseguradoraBorrador() && DIGITOS_POLIZA_PATTERN.test(this.digitosBorrador()) && !this.verificando()
	);

	protected readonly camposDiferentes = computed(() =>
		this.verificacion()
			.diferencias.map((campo) =>
				this.transloco.translate(`features.produccion.datos_contratacion.seguro.campos.${campo}`)
			)
			.join(', ')
	);

	protected onAseguradoraChange(event: Event): void {
		this.aseguradoraBorrador.set(String((event as CustomEvent).detail ?? ''));
		this.seguroEditado.emit();
	}

	protected onDigitosInput(event: Event): void {
		this.digitosBorrador.set(String((event as CustomEvent).detail ?? ''));
		this.seguroEditado.emit();
	}

	protected onConfirmar(): void {
		if (!this.puedeConfirmar()) return;
		this.confirmar.emit({ aseguradoraId: this.aseguradoraBorrador(), digitosPoliza: this.digitosBorrador() });
	}
}
