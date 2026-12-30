import { Component, computed, inject, signal } from '@angular/core';
import { DsButton, DsCard, DsCardContent, DsInput } from '@helvetia-design/angular';
import { InsuranceNavigationService } from '@mnv-autos-clientes/core';
import { P6VersionesService, CarVersion } from '@mnv-autos-clientes/data';
import { TranslocoDirective } from '@jsverse/transloco';

@Component({
	selector: 'lib-step-p6-versiones',
	imports: [DsButton, DsCard, DsCardContent, DsInput, TranslocoDirective],
	templateUrl: './step-p6-versiones.component.html',
	styleUrl: './step-p6-versiones.component.scss',
	host: { class: 'block w-full' }
})
export class StepP6VersionesComponent {
	protected readonly navigation = inject(InsuranceNavigationService);
	private readonly versionesService = inject(P6VersionesService);

	// La selección siempre se deriva del estado recuperado/actual, no de una
	// copia tomada al construir el componente.
	protected readonly selectedVersionId = computed(() => this.versionesService.vehiculoSlices().versionId ?? null);
	protected readonly allVersions = this.versionesService.listadoVersiones;
	
	protected readonly versions = computed(() => {
		const filter = this.appliedFilter().trim().toUpperCase();
		const versionesCatalogo = this.allVersions();
		const versionRecuperada = this.versionesService.vehiculoSlices().versionSeleccionada;
		const versiones =
			versionRecuperada && !versionesCatalogo.some((version) => version.version.id === versionRecuperada.version.id)
				? [versionRecuperada, ...versionesCatalogo]
				: versionesCatalogo;

		if (!filter) return versiones;

		return versiones.filter(version => this.matchesFilter(version, filter));
	});

	protected readonly filterValue = signal<string>('');
	protected readonly appliedFilter = signal<string>('');

	constructor() {
		const vehiculoState = this.versionesService.vehiculoSlices();
		const tipoFlujo = this.versionesService.tipoFlujo();

		switch (tipoFlujo) {
			case 'MANUAL':
				this.versionesService.limpiarErrores();
				if (vehiculoState.modeloSeleccionado?.id) {
					this.versionesService.obtenerVersiones(String(vehiculoState.modeloSeleccionado.id));
				}
				break;
			case 'MATRICULA':
				this.versionesService.cargarVersiones();
				break;
			default:
				break;
		}

	}

	/**
	 * Actualiza el valor del filtro introducido por el usuario.
	 * @param ev Evento emitido por el campo de entrada.
	 */
	onInputUpdate(ev: CustomEvent): void {
		this.filterValue.set(String(ev.detail ?? ''));
	}

	/**
	 * Aplica el filtro actual al listado de versiones.
	 */
	applyFilter(): void {
		this.appliedFilter.set(this.filterValue());
	}

	/**
	 * Comprueba si una versión coincide con el texto filtrado.
	 * @param version Versión a evaluar.
	 * @param filter Texto de búsqueda normalizado.
	 * @returns true si la versión coincide con el filtro.
	 */
	private matchesFilter(version: CarVersion, filter: string): boolean {
		const searchableText = [
			version.marca.nombre,
			version.modelo.nombre,
			version.version.nombre,
			version.cilindradaCc.toString(),
			version.potenciaCv.toString(),
			version.numeroPuertas,
			version.anioLanzamiento,
		]
			.join(' ')
			.toUpperCase();

		return searchableText.includes(filter);
	}

	/**
	 * Selecciona una versión, delega la mutación de estado de forma pura y avanza.
	 * @param version Versión seleccionada.
	 */
	onClickVersion(version: CarVersion): void {
		if (this.versionesService.tipoFlujo() !== 'MANUAL') {
			this.versionesService.seleccionarVersion(version);
			this.navigation.next();
			return;
		}

		this.versionesService.seleccionarVersionManual(version).subscribe({
			next: () => this.navigation.next(),
			error: () => {
				// Se conserva la selección local si el catálogo no estuviera disponible.
				this.versionesService.seleccionarVersion(version);
				this.navigation.next();
			}
		});
	}

	protected esVersionSeleccionada(version: CarVersion): boolean {
		const seleccionada = this.selectedVersionId();
		if (!seleccionada) return false;
		return normalizarVersionId(version.version.id) === normalizarVersionId(seleccionada);
	}
}

function normalizarVersionId(valor: string): string {
	const id = valor.trim();
	return /^\d+$/.test(id) ? id.replace(/^0+(?=\d)/, '') : id;
}
