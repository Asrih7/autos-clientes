import { Component, computed, effect, input, output, signal } from '@angular/core';
import {
	BalButton,
	BalCard,
	BalDivider,
	BalField,
	BalFieldControl,
	BalFieldLabel,
	BalFieldMessage,
	BalHeading,
	BalInput,
	BalSelect,
	BalSelectOption,
	BalTabItem,
	BalTabs
} from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { Marca, Modelo, TipoFlujoVehiculo, VehiculoStateData } from '@mnv-autos/shared';


@Component({
	selector: 'lib-busqueda-vehiculo',
	imports: [
		BalTabs,
		BalTabItem,
		BalField,
		BalFieldLabel,
		BalFieldControl,
		BalButton,
		BalSelect,
		BalSelectOption,
		BalDivider,
		BalInput,
		BalHeading,
		BalCard,
		BalFieldMessage,
		TranslocoDirective
	],
	templateUrl: './busqueda-vehiculo.component.html',
	styleUrl: './busqueda-vehiculo.component.scss'
})
export class BusquedaVehiculoComponent {
	public readonly marcas = input.required<Marca[]>();
	public readonly modelos = input.required<Modelo[]>();
	public readonly flowState = input<VehiculoStateData | null>(null);
	public readonly matriculaEntrada = input('');
	public readonly matriculaValidationError = input<string | null>(null);
	public readonly isSearchingVehiculo = input.required<boolean>();
	public readonly isLoadingMarcas = input.required<boolean>();
	public readonly isLoadingModelos = input.required<boolean>();

	protected readonly pestanaActiva = signal<TipoFlujoVehiculo>('MATRICULA');

	public readonly tabChanged = output<TipoFlujoVehiculo>();
	public readonly manualMarcaSelected = output<string>();
	public readonly manualModeloSelected = output<string>();
	public readonly matriculaChanged = output<string>();
	
	protected readonly searchTriggered = output<{ tipo: 'MATRICULA' | 'BASTIDOR'; valor: string }>();

	protected readonly matriculaLength = computed(() => this.matriculaEntrada().trim().length);
	protected readonly mostrarNoEncuentroMarcaModelo = computed(
		() => !this.flowState()?.marcaSeleccionada?.id || !this.flowState()?.modeloSeleccionado?.id
	);
	protected readonly bastidorLength = signal<number>(0);

	protected readonly matriculaTouched = signal<boolean>(false);
	protected readonly bastidorTouched = signal<boolean>(false);

	protected readonly matriculaErrorVisible = computed(
		() => (this.matriculaTouched() && this.matriculaLength() === 0) || !!this.matriculaValidationError()
	);
	protected readonly bastidorErrorVisible = computed(() => this.bastidorTouched() && this.bastidorLength() === 0);

	constructor() {
		effect(() => {
			const state = this.flowState();
			if (!state) return;

			if (state.tipoFlujo === 'MANUAL') {
				this.pestanaActiva.set(state.tipoFlujo);
			}

			if (state.bastidor) {
				this.bastidorLength.set(state.bastidor.trim().length);
			}
		});
	}

	protected onTabChange(detail: string | undefined): void {
		if (detail === 'MATRICULA' || detail === 'MANUAL' || detail === 'BASTIDOR') {
			const activeTab = detail as TipoFlujoVehiculo;
			this.pestanaActiva.set(activeTab);
			this._limpiarEstadosLocales();
			this.tabChanged.emit(activeTab);
		}
	}

	protected onMarcaChange(event: CustomEvent<string | string[] | undefined>): void {
		const selectedMarcaId = event.detail;
		if (typeof selectedMarcaId === 'string' && selectedMarcaId) {
			this.manualMarcaSelected.emit(selectedMarcaId);
		}
	}

	protected onModeloChange(event: CustomEvent<string | string[] | undefined>): void {
		const selectedModeloId = event.detail;
		if (typeof selectedModeloId === 'string' && selectedModeloId) {
			this.manualModeloSelected.emit(selectedModeloId);
		}
	}

	protected onMatriculaInput(event: CustomEvent<string | undefined>): void {
		this.matriculaTouched.set(true);
		this.matriculaChanged.emit(event.detail || '');
	}

	protected onBastidorInput(event: CustomEvent<string | undefined>): void {
		this.bastidorTouched.set(true);
		this.bastidorLength.set((event.detail || '').trim().length);
	}
	
	protected onMatriculaKeyPress(event: CustomEvent<KeyboardEvent>, currentTextValue: string | undefined): void {
		if (event.detail && event.detail.key === 'Enter') {
			this.ejecutarBusquedaMatricula(currentTextValue);
		}
	}

	protected onBastidorKeyPress(event: CustomEvent<KeyboardEvent>, currentTextValue: string | undefined): void {
		if (event.detail && event.detail.key === 'Enter') {
			this.ejecutarBusquedaBastidor(currentTextValue);
		}
	}

	protected ejecutarBusquedaMatricula(valor: string | undefined): void {
		if (this.isSearchingVehiculo()) return;
		const valorFinal = valor?.trim();

		if (valorFinal) {
			this.searchTriggered.emit({ tipo: 'MATRICULA', valor: valorFinal });
		}
	}

	protected ejecutarBusquedaBastidor(valor: string | undefined): void {
		const valorFinal = valor?.trim();

		if (valorFinal) {
			this.searchTriggered.emit({ tipo: 'BASTIDOR', valor: valorFinal });
		}
	}

	private _limpiarEstadosLocales(): void {
		this.matriculaTouched.set(false);
		this.bastidorTouched.set(false);

		const currentState = this.flowState();

		this.bastidorLength.set(currentState?.bastidor ? currentState.bastidor.trim().length : 0);
	}
}
