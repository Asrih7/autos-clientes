import { Component, computed, input, output } from '@angular/core';
import {
	BalCard,
	BalCardContent,
	BalHeading,
	BalField,
	BalFieldLabel,
	BalFieldControl,
	BalInput,
	BalSelect,
	BalSelectOption,
	BalDate,
	BalButton,
	BalFieldMessage
} from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { esEmpresa, ScrollOnRenderDirective } from '@mnv-autos/shared';

/**
 * Isolated structural model for dropdown configurations.
 */
export interface DatosPersonaOption {
	label: string;
	value: string;
}

/**
 * Clean data contract for the visual rendering layer.
 * Eliminates all external feature dependencies.
 */
export interface DatosPersonalesUiState {
	tipoDocumento?: string | null;
	numeroDocumento?: string | null;
	nacionalidad?: string | null;
	nombre?: string | null;
	primerApellido?: string | null;
	segundoApellido?: string | null;
	fechaNacimiento?: string | null;
	razonSocial?: string | null;
}

@Component({
	selector: 'lib-datos-personales',
	imports: [
		BalCard,
		BalCardContent,
		BalHeading,
		BalField,
		BalFieldLabel,
		BalFieldControl,
		BalInput,
		BalDate,
		BalSelect,
		BalSelectOption,
		BalButton,
		BalFieldMessage,
		TranslocoDirective,
		ScrollOnRenderDirective
	],
	templateUrl: './datos-personales.component.html',
	styleUrl: './datos-personales.component.scss'
})
export class DatosPersonalesComponent {
	public state = input.required<DatosPersonalesUiState>();
	public dataChange = output<Partial<DatosPersonalesUiState>>();

	public documentTypes = input<readonly DatosPersonaOption[]>([]);
	public nationalities = input<readonly DatosPersonaOption[]>([]);
	public nationalitiesLoading = input(false);
	public nationalitiesError = input(false);
	public retryNationalities = output<void>();
	public showNifNationality = input(false);
	public translationPrefix = input<string>('features.cliente.sections');

	public isSavingProject = input<boolean>(false);

	protected readonly areNamesComplete = computed(() =>
		(this.state().nombre || '').length > 0
		&& (this.state().primerApellido || '').length > 0
		&& (this.state().segundoApellido || '').length > 0
	)

	protected readonly hideDatosTomador = computed(() => 
		this.isSavingProject()
		&& this.areNamesComplete()
		&& !esEmpresa(this.state().tipoDocumento)
		&& this.state().tipoDocumento !== 'NIE'
		&& !(this.showNifNationality() && this.state().tipoDocumento === 'NIF')
	)

	protected readonly esEmpresa = esEmpresa;

	protected onTipoDocumentoChange(event: CustomEvent<string | string[] | undefined>): void {
		const rawValue = event.detail;
		const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;

		if (value) {
			this.dataChange.emit({ tipoDocumento: value });
		}
	}
}
