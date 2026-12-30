import { Component, computed, input, output, signal } from '@angular/core';
import {
	DsButton,
	DsCard,
	DsCardContent,
	DsCheckbox,
	DsCheckboxGroup,
	DsIcon,
	DsInput
} from '@helvetia-design/angular';
import { BrandIconCarGreen, BrandIconCarRed } from '@helvetia-design/assets';
import type { DsCheckboxCustomEvent, DsInputCustomEvent } from '@helvetia-design/core';
import { TranslocoDirective } from '@jsverse/transloco';

@Component({
	selector: 'lib-guardar-presupuesto',
	imports: [
		DsButton,
		DsCard,
		DsCardContent,
		DsCheckbox,
		DsCheckboxGroup,
		DsIcon,
		DsInput,
		TranslocoDirective
	],
	templateUrl: './guardar-presupuesto.component.html',
	styleUrl: './guardar-presupuesto.component.scss',
	host: { class: 'w-full' }
})
export class GuardarPresupuestoComponent {
	readonly prefijoTraduccion = input.required<string>();
	readonly emailInicial = input('');
	readonly guardando = input(false);
	readonly guardado = input(false);
	readonly error = input(false);
	readonly guardar = output<string>();
	protected readonly iconoExito = BrandIconCarGreen;
	protected readonly iconoError = BrandIconCarRed;

	protected readonly email = signal('');
	protected readonly privacidadAceptada = signal(false);
	protected readonly mostrarErrores = signal(false);
	protected readonly emailValido = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email().trim()));
	protected readonly formularioValido = computed(() => this.emailValido() && this.privacidadAceptada());

	ngOnInit(): void {
		this.email.set(this.emailInicial().trim());
	}

	protected actualizarEmail(event: DsInputCustomEvent<string | null>): void {
		this.email.set((event.detail ?? '').trim());
	}

	protected actualizarPrivacidad(event: DsCheckboxCustomEvent<boolean>): void {
		this.privacidadAceptada.set(Boolean(event.detail));
	}

	protected solicitarGuardado(): void {
		this.mostrarErrores.set(true);
		if (!this.formularioValido() || this.guardando()) return;
		this.guardar.emit(this.email());
	}
}
