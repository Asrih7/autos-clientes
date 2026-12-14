import { Component, input, output } from '@angular/core';
import {
	BalCard,
	BalHeading,
	BalField,
	BalFieldLabel,
	BalFieldControl,
	BalInput,
	BalSelect,
	BalSelectOption,
	BalDate
} from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { createEmptyDireccion, DropdownOption, esEmpresa, Person, ScrollOnRenderDirective } from '@mnv-autos/shared';


@Component({
	selector: 'lib-datos-cliente',
	imports: [
		BalCard,
		BalHeading,
		BalField,
		BalFieldLabel,
		BalFieldControl,
		BalInput,
		BalDate,
		BalSelect,
		BalSelectOption,
		TranslocoDirective,
		ScrollOnRenderDirective
	],
	templateUrl: './datos-cliente.component.html',
	styleUrl: './datos-cliente.component.scss'
})
export class DatosClienteComponent {
	/** El tomador: la misma persona que usan propietario y conductores. */
	public state = input.required<Person>();
	public dataChange = output<Partial<Person>>();

	public nationalities = input<readonly DropdownOption[]>([]);

	protected readonly esEmpresa = esEmpresa;

	inputDireccion(input?: string) {
		this.dataChange.emit({ direccion: { ...createEmptyDireccion(), codigoPostal: input ?? '' } });
	}
}
