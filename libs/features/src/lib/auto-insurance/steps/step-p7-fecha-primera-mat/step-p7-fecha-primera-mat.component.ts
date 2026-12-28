import { Component, computed, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { DsSelect, DsSelectOption } from '@helvetia-design/angular';
import type { DsSelectCustomEvent } from '@helvetia-design/core';
import { InsuranceNavigationService } from '@mnv-autos-clientes/core';
import { VehiculoStore } from '@mnv-autos-clientes/data';
import { ElementoGrid, GRID_TARJETAS_DEFAULT_MAX_ELEMENTOS, GridTarjetasComponent } from '@mnv-autos-clientes/ui';

@Component({
	selector: 'lib-step-p7-fecha-primera-mat',
	imports: [DsSelect, DsSelectOption, GridTarjetasComponent, TranslocoPipe],
	templateUrl: './step-p7-fecha-primera-mat.component.html',
	host: { class: 'w-full' }
})
export class StepP7FechaPrimeraMatComponent {
	private readonly stateService = inject(VehiculoStore);
	private readonly navigation = inject(InsuranceNavigationService);
	private readonly currentYear = new Date().getFullYear();

	protected readonly years = computed(() => {
		const startYear = Number(this.stateService.state().anioInicioFabricacionVersion);

		if (!Number.isInteger(startYear) || startYear > this.currentYear) {
			return [];
		}

		return Array.from({ length: this.currentYear - startYear + 1 }, (_, index) => {
			const year = this.currentYear - index;
			const age = this.currentYear - year;
			return {
				id: String(year),
				nombre: String(year),
				descripcion: age === 0 ? '< 1 año' : `${age} ${age === 1 ? 'año' : 'años'}`
			};
		});
	});

	protected readonly selectedYear = computed(() => this.stateService.state().anioPrimeraMatriculacion ?? null);
	protected readonly yearsSelect = computed(() => this.years().slice(GRID_TARJETAS_DEFAULT_MAX_ELEMENTOS));

	protected onCardClick(year: ElementoGrid): void {
		this.selectYear(year);
	}

	protected onSelectUpdate(event: DsSelectCustomEvent<string | string[] | null>): void {
		const yearId = event.detail;
		if (!yearId || Array.isArray(yearId)) return;
		// ds-select también emite dsChange al fijar el valor desde código; el select heredado solo emitía por acción del usuario.
		if (yearId === this.selectedYear()) return;

		const year = this.yearsSelect().find((item) => item.id === yearId);
		if (year) this.selectYear(year);
	}

	private selectYear(year: ElementoGrid): void {
		this.stateService.guardarAnioPrimeraMatriculacion(year.id);
		this.navigation.next();
	}
}
