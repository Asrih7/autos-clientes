import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DsButton, DsDivider, DsInput, DsItem, DsList, DsToastService } from '@helvetia-design/angular';
import type { DsInputCustomEvent } from '@helvetia-design/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { InsuranceNavigationService } from '@mnv-autos-clientes/core';
import { MetodoBusqueda, P1BusquedaService, VehiculoStore } from '@mnv-autos-clientes/data';

@Component({
	selector: 'lib-step-p1-busqueda',
	imports: [
		DsButton,
		DsDivider,
		DsInput,
		DsItem,
		DsList,
		TranslocoDirective
	],
	templateUrl: './step-p1-busqueda.component.html'
})
export class StepP1BusquedaComponent {
	private readonly busquedaService = inject(P1BusquedaService);
	private readonly vehiculoStore = inject(VehiculoStore);
	private readonly navigation = inject(InsuranceNavigationService);
	private readonly destroyRef = inject(DestroyRef);
	private readonly toastService = inject(DsToastService);

	protected readonly matriculaValue = signal<string>(this.vehiculoStore.matricula() ?? '');
	protected readonly tipoBusqueda = signal<MetodoBusqueda>('matricula');
	protected readonly errorMsg = this.busquedaService.errorMsg;

	protected readonly isButtonDisabled = computed(() => {
		const valor = this.matriculaValue().trim();
		return valor.length === 0;
	});

	constructor() {
		this.busquedaService.limpiarErrores();
	}

	protected onInputUpdate(event: DsInputCustomEvent<string | null>): void {
		this.matriculaValue.set((event.detail ?? '').toUpperCase());

		if (this.errorMsg()) {
			this.busquedaService.limpiarErrores();
		}
	}

	protected onMatriculaKeyPress(event: CustomEvent<KeyboardEvent>): void {
		if (event.detail && event.detail.key === 'Enter') {
			this.irPorMatricula();
		}
	}

	protected irPorMatricula(): void {
		if (this.isButtonDisabled()) return;

		const valorBusqueda = this.matriculaValue();
		const metodo = this.tipoBusqueda();

		this.busquedaService
			.buscarVehiculo(metodo, valorBusqueda)
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: () => {
					const normalized = this.vehiculoStore.state().matricula;
					if (normalized) {
						this.matriculaValue.set(normalized);
					}
					this.navigation.next();
				}
			});
	}

	protected irPorManual(): void {
		this.toastService.dismissAll();
		this.busquedaService.limpiarErrores();
		this.vehiculoStore.configurarFlujoManual();
		this.navigation.next();
	}
}
