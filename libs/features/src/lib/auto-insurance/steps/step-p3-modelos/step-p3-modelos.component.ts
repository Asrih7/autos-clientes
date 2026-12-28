import { Component, inject, OnInit, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DsSelect, DsSelectOption } from '@helvetia-design/angular';
import type { DsSelectCustomEvent } from '@helvetia-design/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { InsuranceNavigationService } from '@mnv-autos-clientes/core';
import { Modelo, P3ModelosService } from '@mnv-autos-clientes/data';
import { GridTarjetasComponent } from '@mnv-autos-clientes/ui';

@Component({
	selector: 'lib-step-p3-modelos',
	imports: [TranslocoDirective, GridTarjetasComponent, DsSelect, DsSelectOption],
	templateUrl: './step-p3-modelos.component.html'
})
export class StepP3ModelosComponent implements OnInit {
	private readonly modelosService = inject(P3ModelosService);
	private readonly navigation = inject(InsuranceNavigationService);
	private readonly destroyRef = inject(DestroyRef);

	protected readonly errorMsg = this.modelosService.errorMsg;
	protected readonly modelosGrid = this.modelosService.modelosPrincipalesGrid;
	protected readonly modelosSelect = this.modelosService.modelosDesplegableUnicas;
	protected readonly modeloSeleccionado = this.modelosService.modeloSeleccionado;

	constructor() {
		this.modelosService.limpiarErrores();
	}

	ngOnInit(): void {
		// El servicio ya publica el motivo en errorMsg; evita que el error llegue sin gestionar.
		this.modelosService
			.obtenerModelosDisponibles()
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({ error: () => undefined });
	}

	protected onCardClick(modelo: Modelo): void {
		this.modelosService.seleccionarModelo(modelo);
		this.navigation.next();
	}

	protected onSelectUpdate(event: DsSelectCustomEvent<string | string[] | null>): void {
		const idSelected = event.detail;
		if (!idSelected) return;
		// ds-select también emite dsChange al fijar el valor desde código; el select heredado solo emitía por acción del usuario.
		if (idSelected === this.modeloSeleccionado()?.id) return;

		const modeloObjeto = this.modelosSelect().find((m) => m.id === idSelected);
		if (modeloObjeto) {
			this.modelosService.seleccionarModelo(modeloObjeto);
			this.navigation.next();
		}
	}
}
