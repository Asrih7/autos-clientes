import { Component, inject, signal } from '@angular/core';
import { DsButton } from '@helvetia-design/angular';
import { InsuranceNavigationService } from '@mnv-autos-clientes/core';
import { HistorialRiesgoStore } from '@mnv-autos-clientes/data';

@Component({
	selector: 'lib-step-p10-tiene-aseguradora',
	host: { class: 'block w-full' },
	imports: [DsButton],
	templateUrl: './step-p10-tiene-aseguradora.component.html'
})
export class StepP10TieneAseguradoraComponent {
	private readonly historialRiesgoStore = inject(HistorialRiesgoStore);
	private readonly navigation = inject(InsuranceNavigationService);

	protected readonly respuestaSeleccionada = signal<boolean | null>(null);

	constructor() {
		const tieneAseguradora = this.historialRiesgoStore.state().tieneAseguradora;
		this.respuestaSeleccionada.set(tieneAseguradora ?? null);
	}

	protected seleccionarRespuesta(tieneAseguradora: boolean): void {
		this.respuestaSeleccionada.set(tieneAseguradora);
		
		this.historialRiesgoStore.guardarTieneAseguradora(tieneAseguradora);
		this.navigation.next();
	}
}
