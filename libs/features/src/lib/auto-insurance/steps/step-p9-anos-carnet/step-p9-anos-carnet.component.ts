import { Component, computed, inject, signal } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { DsButton, DsInput } from '@helvetia-design/angular';
import type { DsInputCustomEvent } from '@helvetia-design/core';
import { InsuranceNavigationService } from '@mnv-autos-clientes/core';
import { CorePersistenceStore, AutoInsuranceState, HistorialRiesgoStore } from '@mnv-autos-clientes/data';
import { getNumericValue, parseBirthDate, isValidDrivingLicenceAge } from '@mnv-autos-clientes/shared';

@Component({
	selector: 'lib-step-p9-anos-carnet',
	host: { class: 'block w-full' },
	imports: [DsButton, DsInput, TranslocoPipe],
	templateUrl: './step-p9-anos-carnet.component.html'
})
export class StepP9AnosCarnetComponent {
	private readonly historialRiesgoStore = inject(HistorialRiesgoStore);
	private readonly coreStore = inject(CorePersistenceStore);
	private readonly navigation = inject(InsuranceNavigationService);

	protected readonly edadCarnet = signal<number>(18);
	protected readonly showError = signal<boolean>(false);
	protected readonly edadInvalida = computed(() => !Number.isInteger(this.edadCarnet()) || this.edadCarnet() < 18);

	protected readonly errorMessage = computed(() => {
		const currentFullSnapshot = this.getFormData();

		if (this.edadInvalida()) {
			return 'tarificacion.p9.error_edad_minima';
		}
		if (!parseBirthDate(currentFullSnapshot)) {
			return 'tarificacion.p9.error_fecha_nacimiento';
		}
		if (!isValidDrivingLicenceAge(currentFullSnapshot, currentFullSnapshot.historialRiesgo.edadObtencionCarnet)) {
			return 'tarificacion.p9.error_fecha_carnet';
		}

		return null;
	});

	constructor() {
		const edadGuardada = this.historialRiesgoStore.state().edadObtencionCarnet;

		if (edadGuardada !== undefined) {
			this.edadCarnet.set(Math.max(18, edadGuardada));
		} else {
			this.persistValue();
		}
	}

	protected onAgeInput(event: DsInputCustomEvent<string | null>): void {
		const parsedEvent = event.detail;
		if (!parsedEvent) {
			this.edadCarnet.set(0);
			this.persistValue();
			return;
		}

		const numericValue = Number(getNumericValue(parsedEvent));
		const edad = Number.isNaN(numericValue) ? 0 : numericValue;
		this.edadCarnet.set(edad);
		this.showError.set(edad < 18);
		this.persistValue();
	}

	protected disminuirEdad(): void {
		this.edadCarnet.update((edad) => Math.max(18, edad - 1));
		this.persistValue();
	}

	protected aumentarEdad(): void {
		this.edadCarnet.update((edad) => Math.max(18, edad) + 1);
		this.persistValue();
	}

	avanzar(): void {
		this.showError.set(true);
		this.persistValue();

		if (this.edadInvalida() || !isValidDrivingLicenceAge(this.getFormData(), this.edadCarnet())) return;

		this.navigation.next();
	}

	private persistValue(): void {
		this.historialRiesgoStore.guardarEdadObtencionCarnet(this.edadCarnet());
	}

	private getFormData(): AutoInsuranceState {
		const baseSnapshot = this.coreStore.globalSnapshot();
		return {
			...baseSnapshot,
			historialRiesgo: {
				...baseSnapshot.historialRiesgo,
				edadObtencionCarnet: this.edadCarnet()
			}
		};
	}
}
