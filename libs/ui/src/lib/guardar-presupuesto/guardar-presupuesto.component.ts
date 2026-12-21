import { Component, computed, input, output, signal } from '@angular/core';
import {
	BalButton,
	BalCard,
	BalCardContent,
	BalCheckbox,
	BalField,
	BalFieldControl,
	BalFieldLabel,
	BalFieldMessage,
	BalIcon,
	BalInput,
	parseCustomEvent
} from '@baloise/ds-angular';
import { balBrandIconCarGreen, balBrandIconCarRed } from '@baloise/ds-brand-icons';
import { TranslocoDirective } from '@jsverse/transloco';

@Component({
	selector: 'lib-guardar-presupuesto',
	imports: [
		BalButton,
		BalCard,
		BalCardContent,
		BalCheckbox,
		BalField,
		BalFieldControl,
		BalFieldLabel,
		BalFieldMessage,
		BalIcon,
		BalInput,
		TranslocoDirective
	],
	templateUrl: './guardar-presupuesto.component.html',
	host: { class: 'w-full' }
})
export class GuardarPresupuestoComponent {
	readonly prefijoTraduccion = input.required<string>();
	readonly emailInicial = input('');
	readonly guardando = input(false);
	readonly guardado = input(false);
	readonly error = input(false);
	readonly guardar = output<string>();
	protected readonly iconoExito = balBrandIconCarGreen;
	protected readonly iconoError = balBrandIconCarRed;

	protected readonly email = signal('');
	protected readonly privacidadAceptada = signal(false);
	protected readonly mostrarErrores = signal(false);
	protected readonly emailValido = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email().trim()));
	protected readonly formularioValido = computed(() => this.emailValido() && this.privacidadAceptada());

	ngOnInit(): void {
		this.email.set(this.emailInicial().trim());
	}

	protected actualizarEmail(event: Event): void {
		this.email.set((parseCustomEvent(event)?.toString() ?? '').trim());
	}

	protected actualizarPrivacidad(event: Event): void {
		this.privacidadAceptada.set(Boolean(parseCustomEvent(event)));
	}

	protected solicitarGuardado(): void {
		this.mostrarErrores.set(true);
		if (!this.formularioValido() || this.guardando()) return;
		this.guardar.emit(this.email());
	}
}
