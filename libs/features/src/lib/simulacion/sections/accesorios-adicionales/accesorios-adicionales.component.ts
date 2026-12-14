import { Component, input, output } from '@angular/core';
import {
	BalField,
	BalFieldControl,
	BalRadioGroup,
	BalRadio,
	BalInput,
	BalFieldLabel,
	BalCard,
	BalHeading,
} from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { VehiculoStateData } from '@mnv-autos/shared';


@Component({
	selector: 'lib-accesorios-adicionales',
	imports: [
		BalField,
		BalFieldControl,
		BalFieldLabel,
		BalRadioGroup,
		BalRadio,
		BalInput,
		BalCard,
		BalHeading,
		TranslocoDirective
	],
	templateUrl: './accesorios-adicionales.component.html',
	styleUrl: './accesorios-adicionales.component.scss'
})
export class AccesoriosAdicionalesComponent {
	public readonly flowState = input.required<VehiculoStateData>();

	public readonly accesoriosChanged = output<Partial<VehiculoStateData>>();

	protected onRadioFlujoChange(event: CustomEvent<string | number | boolean>): void {
		const seleccion = event.detail as 'SI' | 'NO_DECLARAR';
		const targetSubTab = (seleccion === 'SI') ? 'IMPORTE' : undefined;

		this.accesoriosChanged.emit({
			tipoDeclaracionAccesorios: seleccion,
			pestanaAccesoriosActiva: targetSubTab,
			accesoriosSeleccionados: []
		});
	}

	protected onImporteManualChange(event: CustomEvent<string | undefined>): void {
		const valor = Number(event.detail);

		if (isNaN(valor) || valor <= 0) {
			this.accesoriosChanged.emit({ accesoriosSeleccionados: [] });
			return;
		}

		// const accesorioManual: Accesorio = {
		// 	id: -1,
		// 	descripcion: 'IMPORTE MANUAL',
		// 	precio: valor,
		// 	categoria: '',
		// 	anyo: '',
		// 	codigo: '',
		// 	idModeloVehiculo: Number(this.flowState().modeloSeleccionado?.id),
		// 	mes: 0
		// };

		this.accesoriosChanged.emit({ importeManualAccesorios: valor });
	}
}
