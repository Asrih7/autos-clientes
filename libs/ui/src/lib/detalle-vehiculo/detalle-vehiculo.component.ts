import { Component, computed, effect, input, output } from '@angular/core';
import {
	BalField,
	BalFieldLabel,
	BalFieldControl,
	BalDate,
	BalSelect,
	BalSelectOption,
	BalRadioGroup,
	BalRadio,
	BalHeading,
	BalCard,
	BalInput
} from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { CarroceriaOption, VehiculoStateData, VersionVehiculo } from '@mnv-autos/shared';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef, inject } from '@angular/core';

export interface DropdownSelectionOption {
	label: string;
	value: string;
}

@Component({
	selector: 'lib-detalle-vehiculo',
	imports: [
		BalHeading,
		BalField,
		BalFieldLabel,
		BalFieldControl,
		BalDate,
		BalSelect,
		BalSelectOption,
		BalRadioGroup,
		BalRadio,
		BalCard,
		BalInput,
		TranslocoDirective
	],
	templateUrl: './detalle-vehiculo.component.html',
	styleUrl: './detalle-vehiculo.component.scss'
})
export class DetalleVehiculoComponent {
	public readonly flowState = input.required<VehiculoStateData>();
	public readonly tiposCarroceria = input.required<CarroceriaOption[]>();
	public readonly tiposDeUso = input.required<DropdownSelectionOption[]>();
	public readonly cargandoCarrocerias = input.required<boolean>();
	public readonly detalleChanged = output<Partial<VehiculoStateData>>();
	public readonly cargarCarrozados = output<{ tipoVehiculo: number; codigoActividad: number }>();

	private isOriginalApiDatePopulated = false;

	private cargarCarrozados$ = new Subject<VersionVehiculo>();

	private readonly destroyRef = inject(DestroyRef);

	// REGISTERED LEGACY APPLICATION CATALOG OPTIONS
	protected readonly opcionesOtrosUsos: readonly DropdownSelectionOption[] = [
		{ value: 'ALQUILER_SIN_CONDUCTOR', label: 'Alquiler sin conductor' },
		{ value: 'ALQUILER_CON_CONDUCTOR', label: 'Alquiler con conductor' },
		{ value: 'AUTOESCUELA', label: 'Autoescuela' },
		{ value: 'TAXI_VTC', label: 'Taxi / VTC' },
		{ value: 'TRANSPORTE_MERCANCIAS', label: 'Transporte de mercancías' },
		{ value: 'VEHICULO_EMPRESA', label: 'Vehículo de empresa' },
		{ value: 'AMBULANCIA_URGENCIA', label: 'Uso particular ambulancia emergencias o uvi ambulancia' }
	];

	constructor() {
		effect(
			() => {
				const state = this.flowState();
				if ((state.tipoFlujo === 'MATRICULA' || state.tipoFlujo === 'BASTIDOR') && !this.isOriginalApiDatePopulated) {
					if (state.fechaPrimeraMatriculacion) {
						this.isOriginalApiDatePopulated = true;
					}
				}

				if (!state.fechaPrimeraMatriculacion && state.tipoFlujo === 'MANUAL') {
					this.isOriginalApiDatePopulated = false;
				}
			}
		);

		this._initCargaCarrozadosTrigger();
	}

	protected readonly isFechaDisabled = computed(() => {
		return this.isOriginalApiDatePopulated;
	});

	readonly minDateLimit = computed<string>(() => {
		const year = this.flowState().versionSeleccionada?.anioLanzamiento;
		return year ? `${year}-01-01` : '';
	});

	readonly maxDateLimit = computed<string>(() => {
		const today = new Date();
		const yyyy = today.getFullYear();
		const mm = String(today.getMonth() + 1).padStart(2, '0');
		const dd = String(today.getDate()).padStart(2, '0');
		return `${yyyy}-${mm}-${dd}`;
	});

	protected readonly mostrarCodigoActividad = computed(() => this.flowState().tipoFlujo === 'MANUAL');
	protected readonly mostrarCarroceria = computed(() => this.tiposCarroceria().length > 0);

	private _initCargaCarrozadosTrigger(): void {
		this.cargarCarrozados$
			.pipe(
				debounceTime(500),
				distinctUntilChanged(),
				takeUntilDestroyed(this.destroyRef)
			)
			.subscribe((versionSeleccionada) => {
				const event = {
					tipoVehiculo: Number(versionSeleccionada.tipoVehiculo),
					codigoActividad: Number(versionSeleccionada.codigoActividad)
				}
				this.cargarCarrozados.emit(event);
			});
	}

	protected onDateChange(event: CustomEvent<string | undefined>): void {
		this.detalleChanged.emit({ fechaPrimeraMatriculacion: event.detail || null });
	}

	protected onCodigoActividadChange(event: CustomEvent<string | undefined>) {
		const versionSeleccionada: VersionVehiculo = {
			...this.flowState().versionSeleccionada!,
			codigoActividad: event.detail ?? '',
		};
		this.detalleChanged.emit({ versionSeleccionada });

		// Dispara el debounce que detonará la carga de carrozados
		this.cargarCarrozados$.next(versionSeleccionada);
	}

	protected onRemolqueChange(event: CustomEvent<boolean | string | number | null>): void {
		const tieneRemolque = event.detail === 'true' || event.detail === true;
		this.detalleChanged.emit({ tieneRemolque });
	}

	protected onCarroceriaChange(event: CustomEvent<string | string[] | undefined>): void {
		const rawVal = event.detail;
		const codigoSelected = Array.isArray(rawVal) ? rawVal[0] : rawVal;
		const matched = this.tiposCarroceria().find((c) => c.codigo === codigoSelected) || null;
		this.detalleChanged.emit({ carroceriaSeleccionada: matched });
	}

	protected onTipoUsoChange(event: CustomEvent<string | string[] | undefined>): void {
		const rawVal = event.detail;
		const selectedUso = Array.isArray(rawVal) ? rawVal[0] : rawVal;

		const cleanUso = selectedUso?.toString() || null;

		const updatePayload: Partial<VehiculoStateData> = { tipoUso: cleanUso };
		if (cleanUso !== 'OTROS_USOS') {
			updatePayload.usoOtrosSelected = null;
		}

		this.detalleChanged.emit(updatePayload);
	}

	protected onOtrosUsosSubChange(event: CustomEvent<string | string[] | undefined>): void {
		const rawVal = event.detail;
		const selectedSub = Array.isArray(rawVal) ? rawVal[0] : rawVal;
		this.detalleChanged.emit({ usoOtrosSelected: selectedSub?.toString() || null });
	}
}
