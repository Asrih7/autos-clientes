import { Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
	BalButton,
	BalCard,
	BalCardContent,
	BalCheckbox,
	BalHeading,
	BalIcon,
	BalNotification,
	BalSelect,
	BalSelectOption
} from '@baloise/ds-angular';
import { InsuranceNavigationService } from '@mnv-autos-clientes/core';
import {
	ContratacionStore,
	CorePersistenceStore,
	GenerarProyectoService,
	GrupoModalidades,
	Modalidad,
	P16ModalidadesService,
	P25PeriodosCobroService,
	VehiculoStore
} from '@mnv-autos-clientes/data';
import { GuardarPresupuestoComponent, VehiclePriceSummaryComponent } from '@mnv-autos-clientes/ui';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';

@Component({
	selector: 'lib-step-p16-parrilla-precios',
	imports: [
		BalButton,
		BalCard,
		BalCardContent,
		BalCheckbox,
		BalHeading,
		BalIcon,
		BalNotification,
		BalSelect,
		BalSelectOption,
		GuardarPresupuestoComponent,
		VehiclePriceSummaryComponent,
		TranslocoDirective
	],
	templateUrl: './step-p16-parrilla-precios.component.html',
	styleUrl: './step-p16-parrilla-precios.component.scss'
})
export class StepP16ParrillaPreciosComponent implements OnInit {
	protected readonly modalidadesService = inject(P16ModalidadesService);
	private readonly contratacionStore = inject(ContratacionStore);
	private readonly coreStore = inject(CorePersistenceStore);
	private readonly vehiculoStore = inject(VehiculoStore);
	private readonly generarProyectoService = inject(GenerarProyectoService);
	private readonly periodosCobroService = inject(P25PeriodosCobroService);
	protected readonly navigation = inject(InsuranceNavigationService);
	private readonly router = inject(Router);
	private readonly route = inject(ActivatedRoute);
	private readonly transloco = inject(TranslocoService);

	protected readonly grupos = this.modalidadesService.grupos;
	protected readonly errorTarificacion = this.modalidadesService.errorTarificacion;
	protected readonly periodosCobro = this.periodosCobroService.periodosCobro;
	protected readonly mostrarSelectorFraccionamiento = computed(() => this.periodosCobro().length > 1);
	protected readonly periodicidadSeleccionada = signal(this.contratacionStore.state().periodicidadPago ?? '');
	protected readonly guardandoPresupuesto = signal(false);
	protected readonly presupuestoGuardado = computed(() => Boolean(this.contratacionStore.state().proyectoGuardado));
	protected readonly errorGuardarPresupuesto = signal(false);
	protected readonly emailPresupuesto = computed(() => this.coreStore.datosFormularioActivo().email);

	constructor() {
		effect(() => {
			if (this.modalidadesService.sinPrecios()) {
				void this.router.navigate(['../sin-precio'], { relativeTo: this.route, replaceUrl: true });
			}
		});

		effect(() => {
			const periodosCobro = this.periodosCobro();
			const codigoCotizado = this.contratacionStore.state().cotizacion?.datosCotizacion.codigoPeriodicidad;
			if (!periodosCobro.length || !codigoCotizado || this.periodicidadSeleccionada()) return;

			const codigoInicial = periodosCobro.some((periodo) => periodo.codigo === codigoCotizado)
				? codigoCotizado
				: periodosCobro[0].codigo;
			this.periodicidadSeleccionada.set(codigoInicial);
			this.contratacionStore.guardarPeriodicidadPago(codigoInicial);
			if (codigoInicial !== codigoCotizado) this.modalidadesService.recotizarPorPeriodicidad();
		});
	}

	ngOnInit(): void {
		this.periodosCobroService.cargarPeriodosCobro();
		const requiereRecotizacion = this.coreStore.metadata().requiereRecotizacion === true;
		if (requiereRecotizacion || !this.modalidadesService.cargado()) {
			this.modalidadesService.ejecutarCargaCompleta(requiereRecotizacion);
		}
	}

	protected modalidadSeleccionada(grupo: GrupoModalidades): Modalidad {
		return this.modalidadesService.getModalidadSeleccionadaPorGrupo(grupo);
	}

	protected modalidadEstaSeleccionada(grupo: GrupoModalidades, modalidad: Modalidad): boolean {
		return this.modalidadSeleccionada(grupo).codigo === modalidad.codigo;
	}

	protected debeDeshabilitar(grupo: GrupoModalidades, indice: number): boolean {
		const indiceSeleccionado = grupo.modalidades.findIndex(
			(modalidad) => modalidad.codigo === this.modalidadSeleccionada(grupo).codigo
		);
		return indice < indiceSeleccionado;
	}

	protected cambiarModalidad(grupo: GrupoModalidades, modalidad: Modalidad): void {
		this.modalidadesService.cambiarSeleccionModalidad(grupo, modalidad);
		this.guardarImporteSeleccionado(grupo);
	}

	protected cambiarFranquicia(
		grupo: GrupoModalidades,
		event: BalEvents.BalSelectCustomEvent<string | string[] | undefined>
	): void {
		const codigo = event.detail;
		if (codigo && !Array.isArray(codigo)) {
			this.modalidadesService.seleccionarModalidadPorCodigo(grupo, codigo);
			this.guardarImporteSeleccionado(grupo);
		}
	}

	protected cambiarPeriodoCobro(
		event: BalEvents.BalSelectCustomEvent<string | string[] | undefined>
	): void {
		const codigo = event.detail;
		if (!codigo || Array.isArray(codigo) || codigo === this.periodicidadSeleccionada()) return;

		this.periodicidadSeleccionada.set(codigo);
		this.contratacionStore.guardarPeriodicidadPago(codigo);
		this.modalidadesService.recotizarPorPeriodicidad();
	}

	protected contratar(grupo: GrupoModalidades): void {
		const modalidad = this.modalidadSeleccionada(grupo);
		const etiqueta = getEtiquetaModalidad(grupo, modalidad);

		this.modalidadesService.guardarSeleccionContratacion(grupo, etiqueta);
		this.contratacionStore.guardarImporteModalidadSeleccionada(this.importeMostrado(modalidad));
		this.navigation.next();
	}

	protected guardarPresupuesto(email: string): void {
		if (this.guardandoPresupuesto() || this.presupuestoGuardado()) return;

		this.guardandoPresupuesto.set(true);
		this.errorGuardarPresupuesto.set(false);
		this.coreStore.updateGlobalSlice((state) => ({
			...state,
			datosFormularioActivo: { ...state.datosFormularioActivo, email }
		}));
		this.generarProyectoService.guardar().subscribe({
			next: () => {
				this.guardandoPresupuesto.set(false);
			},
			error: () => {
				this.errorGuardarPresupuesto.set(true);
				this.guardandoPresupuesto.set(false);
			}
		});
	}

	protected modificarDatos(): void {
		this.navigation.resetNavigation();
	}

	protected volver(): void {
		// Desde P16 se vuelve a pantallas que pueden cambiar datos tarificables
		// (por ejemplo, DNI). Al regresar hay que pedir precios actualizados.
		this.coreStore.marcarRecotizacionPendiente();
		this.navigation.back();
	}

	protected tituloVehiculo(): string | null {
		const vehiculo = this.vehiculoStore.state();
		if (vehiculo.versionSeleccionada) {
			return `${vehiculo.versionSeleccionada.marca.nombre} ${vehiculo.versionSeleccionada.modelo.nombre}`;
		}

		const version =
			vehiculo.busqueda?.versiones?.find((item) => item.version.id === vehiculo.versionId) ??
			vehiculo.busqueda?.versiones?.[0];
		return (
			[version?.marca.nombre, version?.modelo.nombre].filter(Boolean).join(' ') ||
			[vehiculo.marcaSeleccionada?.nombre, vehiculo.modeloSeleccionado?.nombre].filter(Boolean).join(' ') ||
			null
		);
	}

	protected detalleVehiculo(): string {
		const vehiculo = this.vehiculoStore.state();
		const versionSeleccionada = vehiculo.versionSeleccionada;
		if (versionSeleccionada) {
			const detalles = [
				versionSeleccionada.version.nombre,
				versionSeleccionada.cilindradaCc && `${versionSeleccionada.cilindradaCc}cc`,
				versionSeleccionada.potenciaCv && `${versionSeleccionada.potenciaCv}CV`,
				versionSeleccionada.numeroPuertas &&
					`${versionSeleccionada.numeroPuertas} ${this.transloco.translate('tarificacion.p16.doors')}`
			]
				.filter(Boolean)
				.join(', ');
			return versionSeleccionada.anioLanzamiento ? `${detalles} (${versionSeleccionada.anioLanzamiento})` : detalles;
		}

		const version =
			vehiculo.busqueda?.versiones?.find((item) => item.version.id === vehiculo.versionId) ??
			vehiculo.busqueda?.versiones?.[0];
		if (!version) return '';
		const detalles = [
			version.version.nombre,
			version.motorizacion.cilindradaCc && `${version.motorizacion.cilindradaCc}cc`,
			version.motorizacion.potenciaCv && `${version.motorizacion.potenciaCv}CV`,
			version.caracteristicas.numeroPuertas &&
				`${version.caracteristicas.numeroPuertas} ${this.transloco.translate('tarificacion.p16.doors')}`
		]
			.filter(Boolean)
			.join(', ');

		return version.comercial.anioLanzamiento ? `${detalles} (${version.comercial.anioLanzamiento})` : detalles;
	}

	protected matriculaVehiculo(): string {
		return this.vehiculoStore.matricula() ?? '';
	}

	protected literalFranquicia(modalidad: Modalidad): string {
		return modalidad.franquicia === 0
			? 'Todo riesgo sin franquicia'
			: `Todo riesgo con franquicia ${this.formatearPrecio(modalidad.franquicia ?? 0)}`;
	}

	protected importeMostrado(modalidad: Modalidad): number {
		return this.esPeriodoAnual() ? modalidad.primaTotal : modalidad.primerRecibo;
	}

	private guardarImporteSeleccionado(grupo: GrupoModalidades): void {
		const modalidad = this.modalidadesService.getModalidadSeleccionadaPorGrupo(grupo);
		this.contratacionStore.guardarImporteModalidadSeleccionada(this.importeMostrado(modalidad));
	}

	private esPeriodoAnual(): boolean {
		const periodo = this.periodosCobro().find((item) => item.codigo === this.periodicidadSeleccionada());
		const valor = `${this.periodicidadSeleccionada()} ${periodo?.descripcion ?? ''}`
			.normalize('NFD')
			.replace(/[\u0300-\u036f]/g, '')
			.toUpperCase();

		return valor.includes('ANUA');
	}

	protected formatearPrecio(precio: number): string {
		return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(precio);
	}
}

export function getEtiquetaModalidad(
	grupo: Pick<GrupoModalidades, 'descripcion'>,
	modalidad: Pick<Modalidad, 'descripcion'>
): string {
	const nombreGrupo = grupo.descripcion.trim();
	const nombreModalidad = modalidad.descripcion.trim();
	if (!nombreGrupo) return nombreModalidad;
	if (!nombreModalidad || sonElMismoLiteral(nombreGrupo, nombreModalidad)) return nombreGrupo;
	return normalizarLiteral(nombreModalidad).startsWith(normalizarLiteral(nombreGrupo))
		? nombreModalidad
		: `${nombreGrupo} + ${nombreModalidad}`;
}

function sonElMismoLiteral(primero: string, segundo: string): boolean {
	return normalizarLiteral(primero) === normalizarLiteral(segundo);
}

function normalizarLiteral(valor: string): string {
	return valor
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLocaleLowerCase('es-ES')
		.replace(/\s+/g, ' ')
		.trim();
}
