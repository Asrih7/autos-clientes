import { Component, computed, inject, OnInit } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { DsSelect, DsSelectOption } from '@helvetia-design/angular';
import type { DsSelectCustomEvent } from '@helvetia-design/core';
import { InsuranceNavigationService } from '@mnv-autos-clientes/core';
import { P12AniosAseguradoService } from '@mnv-autos-clientes/data';
import { ElementoGrid, GridTarjetasComponent } from '@mnv-autos-clientes/ui';

@Component({
	selector: 'lib-step-p12-anos-asegurado',
	imports: [DsSelect, DsSelectOption, GridTarjetasComponent, TranslocoPipe],
	templateUrl: './step-p12-anos-asegurado.component.html',
	host: { class: 'block w-full' }
})
export class StepP12AnosAseguradoComponent implements OnInit {
	private readonly aniosAseguradoService = inject(P12AniosAseguradoService);
	private readonly navigation = inject(InsuranceNavigationService);

	protected readonly errorMsg = this.aniosAseguradoService.errorMsg;
	protected readonly opciones = this.aniosAseguradoService.opciones;
	protected readonly opcionesGrid = computed(() => this.opciones().slice(0, 25));
	protected readonly opcionSeleccionada = this.aniosAseguradoService.opcionSeleccionada;

	ngOnInit(): void {
		this.aniosAseguradoService.cargarOpciones();
	}

	protected onCardClick(opcion: ElementoGrid): void {
		this.aniosAseguradoService.seleccionarOpcion(opcion);
		this.navigation.next();
	}

	protected onSelectUpdate(event: DsSelectCustomEvent<string | string[] | null>): void {
		const id = event.detail;
		if (!id || Array.isArray(id)) return;
		// ds-select también emite dsChange al fijar el valor desde código; el select heredado solo emitía por acción del usuario.
		if (id === this.opcionSeleccionada()) return;
		const opcion = this.opciones().find((item) => item.id === id);
		if (opcion) {
			this.aniosAseguradoService.seleccionarOpcion(opcion);
			this.navigation.next();
		}
	}
}
