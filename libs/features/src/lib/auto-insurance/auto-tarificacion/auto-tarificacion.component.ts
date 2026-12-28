import { Component, computed, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import {
	DsButton,
	DsCard,
	DsCardContent,
	DsHeading,
	DsIcon,
	DsProgressBar,
	DsSpinner,
	DsTag,
	DsTagGroup
} from '@helvetia-design/angular';
import { BrandIconCarGreen } from '@helvetia-design/assets';
import { TranslocoDirective } from '@jsverse/transloco';
import { InsuranceNavigationService, InsuranceFlowService, LoadingService } from '@mnv-autos-clientes/core';
import { HelpPopoverComponent } from '@mnv-autos-clientes/ui';

@Component({
	selector: 'lib-auto-tarificacion',
	imports: [
		RouterOutlet,
		DsButton,
		DsIcon,
		DsProgressBar,
		DsSpinner,
		DsTagGroup,
		DsTag,
		HelpPopoverComponent,
		TranslocoDirective,
		DsCard,
		DsCardContent,
		DsHeading
	],
	templateUrl: './auto-tarificacion.component.html',
	styleUrl: './auto-tarificacion.component.scss'
})
export class AutoTarificacionComponent {
	protected readonly navigation = inject(InsuranceNavigationService);
	private readonly flowService = inject(InsuranceFlowService);
	private readonly loadingService = inject(LoadingService);

	protected readonly isLoading = this.loadingService.isLoading;
	protected readonly iconoCoche = BrandIconCarGreen;

	progressPercentage = computed(() => {
		const current = this.navigation.currentStep();
		const activeMap = this.flowService.activeStepsMap();
		const currentIndex = activeMap.indexOf(current);
		const ultimoPasoTarificacion = activeMap.indexOf('datos-contacto');
		if (currentIndex === -1 || ultimoPasoTarificacion === -1) return 0;

		// El primer paso ("busqueda") ocupa el índice 0 y debe mostrar la barra sin avance.
		return (Math.min(currentIndex, ultimoPasoTarificacion) / ultimoPasoTarificacion) * 100;
	});

	canAdvanceCurrentStep = computed(() => this.navigation.canGoForward());

	protected mostrarFlechaAvance(): boolean {
		return this.navigation.currentStep() !== 'precios';
	}

	mostrarCabeceraPaso = computed(
		() =>
			![
				'busqueda',
				'precios',
				'sin-precio',
				'contratacion',
				'coberturas-opcionales',
				'matricula',
				'segundo-conductor',
				'propietario-conductor',
				'tomador',
				'conductor-vehiculo',
				'datos-segundo-conductor',
				'propietario-vehiculo',
				'datos-bancarios',
				'resumen'
			].includes(this.navigation.currentStep())
	);

	tooltipText = computed(() => {
		switch (this.navigation.currentStep()) {
			case 'fecha-matriculacion':
				return 'tooltips.fecha-matriculacion';
			case 'fecha-nacimiento':
				return 'tooltips.fecha-nacimiento';
			case 'anos-carnet':
				return 'tooltips.anos-carnet';
			case 'tiene-aseguradora':
				return 'tooltips.tiene-aseguradora';
			case 'fecha-primera-matriculacion':
				return 'tooltips.fecha-primera-matriculacion';
			case 'anos-asegurado':
				return 'tooltips.anos-asegurado';
			case 'historial-partes':
				return 'tooltips.historial-partes';

			default:
				return null;
		}
	});
}
