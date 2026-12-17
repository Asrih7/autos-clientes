import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
	BalButton,
	BalDate,
	BalField,
	BalFieldControl,
	BalFieldLabel,
	BalFieldMessage,
	BalInput,
	parseCustomEvent
} from '@baloise/ds-angular';
import { InsuranceNavigationService } from '@mnv-autos-clientes/core';
import {
	ContratacionStore,
	CorePersistenceStore,
	getPrecioMostradoModalidad,
	P1BusquedaService,
	VehiculoStore
} from '@mnv-autos-clientes/data';
import { VehiclePriceSummaryComponent } from '@mnv-autos-clientes/ui';
import { TranslocoDirective } from '@jsverse/transloco';

type VehiculoEncontradoPorMatricula = {
	readonly fechaPrimeraMatriculacion?: string;
	readonly versiones: ReadonlyArray<{
		readonly marca: { readonly id: string; readonly nombre: string };
		readonly modelo: { readonly id: string; readonly nombre: string };
	}>;
};

@Component({
	selector: 'lib-step-p21-matricula',
	imports: [
		BalButton,
		BalDate,
		BalField,
		BalFieldControl,
		BalFieldLabel,
		BalFieldMessage,
		BalInput,
		TranslocoDirective,
		VehiclePriceSummaryComponent
	],
	templateUrl: './step-p21-matricula.component.html',
	host: { class: 'w-full' }
})
export class StepP21MatriculaComponent {
	private readonly vehiculoStore = inject(VehiculoStore);
	private readonly contratacionStore = inject(ContratacionStore);
	private readonly corePersistenceStore = inject(CorePersistenceStore);
	private readonly navigation = inject(InsuranceNavigationService);
	private readonly busquedaVehiculo = inject(P1BusquedaService);
	private readonly destroyRef = inject(DestroyRef);

	protected readonly matricula = signal(this.vehiculoStore.state().matricula ?? '');
	protected readonly fechaMatriculacion = signal(this.fechaInicial());
	private readonly datosVerificados = signal(this.datosIniciales());
	protected readonly comprobandoMatricula = signal(false);
	protected readonly errorMatricula = signal<'no-coincide' | 'consulta' | null>(null);
	protected readonly mostrarErrores = signal(false);

	protected readonly modalidad = computed(() => this.contratacionStore.state().modalidadSeleccionada ?? null);
	protected readonly precio = computed(() => getPrecioMostradoModalidad(this.modalidad(), this.contratacionStore.state()));
	protected readonly matriculaInvalida = computed(() => this.mostrarErrores() && !this.tieneMatricula());
	protected readonly fechaInvalida = computed(() => this.mostrarErrores() && !this.tieneFechaValida());
	protected readonly datosActuales = computed(() => `${this.normalizarMatricula(this.matricula())}|${this.fechaMatriculacion()}`);
	protected readonly requiereComprobacion = computed(() => this.datosVerificados() !== this.datosActuales());
	protected readonly puedeAvanzar = computed(
		() =>
			!this.comprobandoMatricula() &&
			this.errorMatricula() === null &&
			this.tieneMatricula() &&
			// En P21 manual la consulta de matrícula puede aportar una fecha que aún
			// no está en el formulario. Dejamos lanzar esa consulta; solo se avanza
			// cuando ya existe una fecha válida, introducida o devuelta por el servicio.
			(this.tieneFechaValida() || (this.esFlujoManual() && this.requiereComprobacion()))
	);

	protected actualizarMatricula(event: Event): void {
		this.matricula.set((parseCustomEvent(event)?.toString() ?? '').toUpperCase());
		this.errorMatricula.set(null);
	}

	protected actualizarFecha(event: Event): void {
		this.fechaMatriculacion.set(parseCustomEvent(event)?.toString() ?? '');
		this.errorMatricula.set(null);
	}

	protected volver(): void {
		this.navigation.back();
	}

	protected continuar(): void {
		this.mostrarErrores.set(true);
		if (!this.puedeAvanzar()) return;
		if (this.esFlujoManual() && this.requiereComprobacion()) {
			this.comprobarVehiculoManual();
			return;
		}

		this.guardarDatosYAvanzar();
	}

	private comprobarVehiculoManual(): void {
		this.comprobandoMatricula.set(true);
		this.errorMatricula.set(null);

		this.busquedaVehiculo
			.consultarVehiculoPorMatricula(this.matricula())
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: (vehiculo) => {
					this.comprobandoMatricula.set(false);
					if (!this.coincideConSeleccionManual(vehiculo)) {
						this.errorMatricula.set('no-coincide');
						return;
					}

					this.actualizarFechaDesdeBusqueda(vehiculo.fechaPrimeraMatriculacion);
					this.datosVerificados.set(this.datosActuales());
					this.guardarDatosYAvanzar();
				},
				error: () => {
					this.errorMatricula.set('consulta');
					this.comprobandoMatricula.set(false);
				}
			});
	}

	private guardarDatosYAvanzar(): void {
		const fecha = this.parseFecha(this.fechaMatriculacion());
		if (!fecha) return;

		this.vehiculoStore.guardarMatriculaYFechaOriginal(
			this.normalizarMatricula(this.matricula()),
			fecha.day,
			fecha.month,
			fecha.year
		);
		this.navigation.next();
	}

	protected tituloVehiculo(): string {
		const vehiculo = this.vehiculoStore.state();
		const version = vehiculo.versionSeleccionada;
		return version
			? `${version.marca.nombre} ${version.modelo.nombre}`
			: [vehiculo.marcaSeleccionada?.nombre, vehiculo.modeloSeleccionado?.nombre].filter(Boolean).join(' ') ||
					'Vehículo seleccionado';
	}

	protected detalleVehiculo(): string {
		const version = this.vehiculoStore.state().versionSeleccionada;
		return version
			? [
					version.version.nombre,
					`${version.cilindradaCc}cc`,
					`${version.potenciaCv}CV`,
					`${version.numeroPuertas} puertas`,
					`(${version.anioLanzamiento})`
				].join(', ')
			: '';
	}

	private fechaInicial(): string {
		const vehiculo = this.vehiculoStore.state();
		const mes = String(vehiculo.mesPrimerMatricula ?? '').padStart(2, '0');
		const anio = String(vehiculo.anioPrimerMatricula ?? '');
		const dia = String(vehiculo.diaPrimerMatricula ?? '01').padStart(2, '0');
		return /^\d{2}$/.test(mes) && /^\d{4}$/.test(anio) && /^\d{2}$/.test(dia)
			? `${anio}-${mes}-${dia}`
			: '';
	}

	private datosIniciales(): string {
		const matricula = this.normalizarMatricula(this.vehiculoStore.state().matricula ?? '');
		return matricula ? `${matricula}|${this.fechaInicial()}` : '';
	}

	private actualizarFechaDesdeBusqueda(fechaBusqueda?: string): void {
		const fechaExacta = this.fechaIsoDesdeApi(fechaBusqueda);
		if (!fechaExacta) return;

		this.fechaMatriculacion.set(fechaExacta);
	}

	private coincideConSeleccionManual(vehiculoMatriculado: VehiculoEncontradoPorMatricula): boolean {
		const vehiculoManual = this.vehiculoStore.state();
		const marcaSeleccionada = vehiculoManual.marcaSeleccionada;
		const modeloSeleccionado = vehiculoManual.modeloSeleccionado;
		if (!marcaSeleccionada || !modeloSeleccionado) return false;

		return vehiculoMatriculado.versiones.some(
			(resultado) =>
				this.coincideVehiculo(
					marcaSeleccionada.id,
					marcaSeleccionada.nombre,
					resultado.marca.id,
					resultado.marca.nombre
				) &&
				this.coincideVehiculo(
					modeloSeleccionado.id,
					modeloSeleccionado.nombre,
					resultado.modelo.id,
					resultado.modelo.nombre
				)
			)
	}

	private coincideVehiculo(
		idEsperado: string | number | undefined,
		nombreEsperado: string,
		idRecibido: string | number | undefined,
		nombreRecibido: string
	): boolean {
		const coincidePorId =
			idEsperado != null && idRecibido != null && String(idEsperado) === String(idRecibido);
		return coincidePorId || this.normalizarTexto(nombreEsperado) === this.normalizarTexto(nombreRecibido);
	}

	private fechaIsoDesdeApi(fecha?: string): string | null {
		if (!fecha) return null;
		const fechaIso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(fecha);
		const fechaEuropea = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(fecha);
		const valor = fechaIso
			? `${fechaIso[1]}-${fechaIso[2].padStart(2, '0')}-${fechaIso[3].padStart(2, '0')}`
			: fechaEuropea
				? `${fechaEuropea[3]}-${fechaEuropea[2].padStart(2, '0')}-${fechaEuropea[1].padStart(2, '0')}`
				: null;
		if (!valor) return null;

		return this.parseFecha(valor) ? valor : null;
	}

	private parseFecha(value: string): { day: string; month: string; year: string } | null {
		const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
		if (!match) return null;

		const [year, month, day] = match.slice(1);
		const fecha = new Date(Number(year), Number(month) - 1, Number(day));
		return fecha.getFullYear() === Number(year) && fecha.getMonth() === Number(month) - 1 && fecha.getDate() === Number(day)
			? { year, month, day }
			: null;
	}

	private tieneMatricula(): boolean {
		return Boolean(this.matricula().trim());
	}

	private tieneFechaValida(): boolean {
		return Boolean(this.parseFecha(this.fechaMatriculacion()));
	}

	private esFlujoManual(): boolean {
		return this.corePersistenceStore.metadata().tipoFlujo === 'MANUAL';
	}

	private normalizarMatricula(matricula: string): string {
		return matricula.trim().toUpperCase().replace(/\s/g, '');
	}

	private normalizarTexto(valor: string): string {
		return valor
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toUpperCase()
			.trim();
	}
}
