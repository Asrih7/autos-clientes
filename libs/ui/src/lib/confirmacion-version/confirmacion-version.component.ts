import { Component, computed, output, signal, effect, untracked, input, CUSTOM_ELEMENTS_SCHEMA, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
	BalBreakpointsService,
	BalButton,
	BalCard,
	BalField,
	BalFieldControl,
	BalHeading,
	BalIcon,
	BalInput,
	BalPagination,
	BalRadio,
	BalRadioGroup,
	BalSelect,
	BalSelectOption,
	BalSpinner,
	parseCustomEvent
} from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { FilterDropdownOption, TipoFiltroVersion, VehiculoStateData, VersionVehiculo } from '@mnv-autos/shared';


@Component({
	selector: 'lib-confirmacion-version',
	standalone: true,
	imports: [
		CommonModule,
		BalHeading,
		BalSelect,
		BalSelectOption,
		BalField,
		BalFieldControl,
		BalInput,
		TranslocoDirective,
		BalSpinner,
		BalRadioGroup,
		BalRadio,
		BalIcon,
		BalPagination,
		BalButton,
		BalCard
	],
	schemas: [CUSTOM_ELEMENTS_SCHEMA],
	templateUrl: './confirmacion-version.component.html',
	styleUrl: './confirmacion-version.component.scss'
})
export class ConfirmacionVersionComponent {
	public readonly flowState = input<VehiculoStateData | null>(null);

	protected readonly breakpoints = inject(BalBreakpointsService);
	// --- 1. Pure Visual Input Signals from Store ---
	public readonly listaVersiones = input.required<VersionVehiculo[]>();
	public readonly cargandoVersiones = input.required<boolean>();
	public readonly versionMasContratadaId = input<string | null>(null);
	public readonly marcaYModelo = input.required<string>();

	// --- 2. Component Boundary Outputs ---
	public readonly versionConfirmada = output<VersionVehiculo>();

	// --- 3. Reactive UI Component Slices ---
	protected readonly currentPage = signal<number>(1);
	protected readonly pageSize = signal<number>(5);

	// --- 4. Section Local Presentation Filters ---
	protected readonly filtroGlobal = signal<string>('');
	protected readonly filtroAnio = signal<string | null>(null);
	protected readonly filtroPuertas = signal<string | null>(null);
	protected readonly filtroCilindrada = signal<string | null>(null);
	protected readonly filtroPotencia = signal<string | null>(null);
	protected readonly filtroCombustible = signal<string | null>(null);
	protected readonly filtroVersionTipo = signal<string | null>(null);

	protected readonly versionSeleccionadaId = signal<string | null>(null);

	constructor() {
		effect(() => {
			// 1. Check if a version has already been chosen/saved in state
			const savedVersionId = this.flowState()?.versionSeleccionada?.id;
			const recomendadoId = this.versionMasContratadaId();

			untracked(() => {
				if (savedVersionId) {
					// Hydrate the visual checkbox check marker cleanly
					this.versionSeleccionadaId.set(String(savedVersionId).trim());
				} else if (recomendadoId) {
					// Fallback to recommendation only if state is clean
					this.versionSeleccionadaId.set(String(recomendadoId).trim());
				}
			});
		});

		/**
		 * Handles matching pagination indexes automatically based on selection
		 */
		effect(() => {
			const targetId = this.versionSeleccionadaId();
			const lista = this.versionesFiltradas();
			const size = this.pageSize();

			if (targetId && lista.length > 0) {
				const activeIndex = lista.findIndex((v) => v.id === targetId);
				if (activeIndex !== -1) {
					const computedPage = Math.floor(activeIndex / size) + 1;
					untracked(() => {
						this.currentPage.set(computedPage);
					});
				}
			}
		});
	}


	/**
	 * Motor de filtrado acumulativo declarativo puro con prioridad destacada
	 */
	protected readonly versionesFiltradas = computed<VersionVehiculo[]>(() => {
		let resultado = this.listaVersiones();
		const busqueda = this.filtroGlobal().toLowerCase().trim();
		const recomendadoId = this.versionMasContratadaId();

		// A. Aplicar búsquedas de texto global
		if (busqueda) {
			resultado = resultado.filter(
				(v) =>
					v.nombre.toLowerCase().includes(busqueda) ||
					v.numeroPuertas.toLowerCase().includes(busqueda) ||
					v.combustible.toLowerCase().includes(busqueda) ||
					v.cilindradaCc.toLowerCase().includes(busqueda) ||
					v.potenciaCv.toLowerCase().includes(busqueda) ||
					v.anioLanzamiento.toLowerCase().includes(busqueda)
			);
		}

		// B. Aplicar filtros combinados por selectores dropdown
		if (this.filtroAnio()) resultado = resultado.filter((v) => v.anioLanzamiento === this.filtroAnio());
		if (this.filtroPuertas()) resultado = resultado.filter((v) => v.numeroPuertas === this.filtroPuertas());
		if (this.filtroCilindrada()) resultado = resultado.filter((v) => v.cilindradaCc === this.filtroCilindrada());
		if (this.filtroCombustible()) resultado = resultado.filter((v) => v.combustible === this.filtroCombustible());
		if (this.filtroPotencia()) resultado = resultado.filter((v) => v.potenciaCv === this.filtroPotencia());
		if (this.filtroVersionTipo()) resultado = resultado.filter((v) => v.nombre === this.filtroVersionTipo());

		// C. PRIORIZACIÓN: Colocar la versión más contratada/recomendada en primer lugar
		if (recomendadoId) {
			const indexMasContratado = resultado.findIndex((v) => v.id === recomendadoId);
			if (indexMasContratado > 0) {
				const copia = [...resultado];
				const [itemDestacado] = copia.splice(indexMasContratado, 1);
				return [itemDestacado, ...copia];
			}
		}

		return resultado;
	});


	/**
	 * Paginación reactiva declarativa
	 */
	protected readonly versionesPaginadas = computed<VersionVehiculo[]>(() => {
		const lista = this.versionesFiltradas();
		const size = this.pageSize();
		
		const total = Math.ceil(lista.length / size);
		const page = Math.min(this.currentPage(), total || 1);
		const start = (page - 1) * size;

		return lista.slice(start, start + size);
	});

	protected readonly totalPages = computed<number>(() => {
		const total = Math.ceil(this.versionesFiltradas().length / this.pageSize());
		return total > 0 ? total : 1;
	});

	protected readonly objetoVersionSeleccionada = computed<VersionVehiculo | null>(() => {
		const id = this.versionSeleccionadaId();
		return id ? this.listaVersiones().find((v) => v.id === id) || null : null;
	});

	protected readonly botonDeshabilitado = computed<boolean>(() => {
		return !this.versionSeleccionadaId() || this.cargandoVersiones();
	});

	// Dropdown Option Generators
	protected readonly opcionesAnio = computed(() => this.mapearOpcionesUnique('anioLanzamiento'));
	protected readonly opcionesPuertas = computed(() => this.mapearOpcionesUnique('numeroPuertas'));
	protected readonly opcionesCilindrada = computed(() => this.mapearOpcionesUnique('cilindradaCc'));
	protected readonly opcionesPotencia = computed(() => this.mapearOpcionesUnique('potenciaCv'));
	protected readonly opcionesCombustible = computed(() => this.mapearOpcionesUnique('combustible'));
	protected readonly opcionesVersionTipo = computed(() => this.mapearOpcionesUnique('nombre'));

	private mapearOpcionesUnique(propiedad: keyof VersionVehiculo): FilterDropdownOption[] {
		const valoresValidos = this.versionesFiltradas()
			.map((v) => v[propiedad])
			.filter((valor): valor is string => typeof valor === 'string' && valor.trim().length > 0);

		const unicos = Array.from(new Set(valoresValidos));
		return unicos.map((val) => ({ label: val, value: val }));
	}

	protected onFiltroChanged(tipo: TipoFiltroVersion, event: Event): void {
		const parsedEvent = parseCustomEvent(event);
		if (parsedEvent === undefined) return;

		const value = Array.isArray(parsedEvent) ? parsedEvent[0] : parsedEvent;
		const validatedValue =
			typeof value === 'string' && value.trim().length > 0 && value !== 'RESET_CLEAR' ? value : null;

		switch (tipo) {
			case 'anio':
				this.filtroAnio.set(validatedValue);
				break;
			case 'numeroPuertas':
				this.filtroPuertas.set(validatedValue);
				break;
			case 'cilindradaCc':
				this.filtroCilindrada.set(validatedValue);
				break;
			case 'potenciaCv':
				this.filtroPotencia.set(validatedValue);
				break;
			case 'combustible':
				this.filtroCombustible.set(validatedValue);
				break;
			case 'versionTipo':
				this.filtroVersionTipo.set(validatedValue);
				break;
		}
		this.currentPage.set(1);
	}

	protected onSearchInput(event: CustomEvent<string | undefined>): void {
		this.filtroGlobal.set(event.detail || '');
		this.currentPage.set(1);
	}

	protected onPageChange(event: CustomEvent<number>): void {
		const page = Number(event.detail);
		if (!isNaN(page) && page > 0) {
			this.currentPage.set(page);
		}
	}

	protected onTileSelected(event: CustomEvent<string | number | boolean | null | undefined>): void {
		const rawId = event.detail;
		if (rawId === null || rawId === undefined) return;

		const parsedId = String(rawId).trim();
		if (parsedId.length > 0) {
			this.versionSeleccionadaId.set(parsedId);
		}
	}

	protected confirmarVersion(): void {
		if (this.botonDeshabilitado()) return;
		const versionElegida = this.objetoVersionSeleccionada();
		if (versionElegida) {
			this.versionConfirmada.emit(versionElegida);
		}
	}
}
