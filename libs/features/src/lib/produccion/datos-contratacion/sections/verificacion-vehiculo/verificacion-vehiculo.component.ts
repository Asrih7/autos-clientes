import { Component, computed, inject, input, linkedSignal, output } from '@angular/core';
import {
	BalButton,
	BalField,
	BalFieldControl,
	BalFieldLabel,
	BalIcon,
	BalInput,
	BalNotification
} from '@baloise/ds-angular';
import { balBrandIconCarPurple } from '@baloise/ds-brand-icons';
import { balIconInfoCircle } from '@baloise/ds-icons';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import type { VerificacionVehiculoState } from '@mnv-autos/data';
import { CardAccordionComponent } from '@mnv-autos/ui';

@Component({
	selector: 'lib-verificacion-vehiculo',
	imports: [
		TranslocoDirective,
		CardAccordionComponent,
		BalButton,
		BalField,
		BalFieldControl,
		BalFieldLabel,
		BalIcon,
		BalInput,
		BalNotification
	],
	templateUrl: './verificacion-vehiculo.component.html'
})
export class VerificacionVehiculoComponent {
	private readonly transloco = inject(TranslocoService);

	readonly verificacion = input.required<VerificacionVehiculoState>();
	/** Matrícula del vehículo (la ya informada o la verificada). */
	readonly matricula = input<string>('');

	/** El usuario ha modificado la matrícula: el resultado anterior deja de ser válido. */
	readonly matriculaEditada = output<void>();
	readonly confirmar = output<string>();

	/** Lo que se está escribiendo; solo pasa al estado del vehículo cuando la verificación coincide. */
	protected readonly borrador = linkedSignal(() => this.matricula());

	protected readonly iconoVehiculo = balBrandIconCarPurple;
	protected readonly iconoInfo = balIconInfoCircle;

	protected readonly verificando = computed(() => this.verificacion().estado === 'VERIFICANDO');
	protected readonly puedeConfirmar = computed(() => this.borrador().trim().length > 0 && !this.verificando());

	/** Campos que no coinciden, ya traducidos y separados por comas. */
	protected readonly camposDiferentes = computed(() =>
		this.verificacion()
			.diferencias.map((campo) =>
				this.transloco.translate(`features.produccion.datos_contratacion.vehiculo.campos.${campo}`)
			)
			.join(', ')
	);

	protected onMatriculaInput(event: Event): void {
		this.borrador.set(String((event as CustomEvent).detail ?? '').toUpperCase());
		this.matriculaEditada.emit();
	}

	protected onConfirmar(): void {
		if (this.puedeConfirmar()) this.confirmar.emit(this.borrador());
	}
}
