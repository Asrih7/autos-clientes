import { Component, inject, OnInit } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { DsSelect, DsSelectOption } from '@helvetia-design/angular';
import type { DsSelectCustomEvent } from '@helvetia-design/core';
import { InsuranceNavigationService } from '@mnv-autos-clientes/core';
import { Aseguradora, P11AseguradorasService } from '@mnv-autos-clientes/data';
import { ElementoGrid, GridTarjetasComponent } from '@mnv-autos-clientes/ui';

@Component({
	selector: 'lib-step-p11-lista-aseguradoras',
	host: { class: 'w-full' },
	imports: [DsSelect, DsSelectOption, GridTarjetasComponent, TranslocoPipe],
	templateUrl: './step-p11-lista-aseguradoras.component.html'
})
export class StepP11ListaAseguradorasComponent implements OnInit {
	private readonly aseguradorasService = inject(P11AseguradorasService);
	private readonly navigation = inject(InsuranceNavigationService);

	protected readonly errorMsg = this.aseguradorasService.errorMsg;
	protected readonly aseguradorasGrid = this.aseguradorasService.aseguradorasPrincipalesGrid;
	protected readonly aseguradorasSelect = this.aseguradorasService.aseguradorasDesplegable;
	protected readonly aseguradoraSeleccionada = this.aseguradorasService.aseguradoraSeleccionada;

	constructor() {
		this.aseguradorasService.limpiarErrores();
	}

	ngOnInit(): void {
		this.aseguradorasService.cargarAseguradoras();
	}

	protected onCardClick(elemento: ElementoGrid): void {
		this.seleccionarAseguradora({
			id: elemento.id,
			nombre: elemento.nombre,
			logoUrl: elemento.logoUrl ?? ''
		});
	}

	protected onSelectUpdate(event: DsSelectCustomEvent<string | string[] | null>): void {
		const id = event.detail;
		if (!id || Array.isArray(id)) return;
		// ds-select también emite dsChange al fijar el valor desde código; el select heredado solo emitía por acción del usuario.
		if (id === this.aseguradoraSeleccionada()?.id) return;

		const aseguradora = this.aseguradorasSelect().find((item) => item.id === id);
		if (aseguradora) this.seleccionarAseguradora(aseguradora);
	}

	private seleccionarAseguradora(aseguradora: Aseguradora): void {
		this.aseguradorasService.seleccionarAseguradora(aseguradora);
		this.navigation.next();
	}
}
