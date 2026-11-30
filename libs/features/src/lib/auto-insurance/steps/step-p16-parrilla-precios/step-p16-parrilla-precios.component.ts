import { Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
	BalButton,
	BalCard,
	BalCardContent,
	BalCheckbox,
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
	P25PeriodosCobroService
} from '@mnv-autos-clientes/data';
import { GuardarPresupuestoComponent } from '@mnv-autos-clientes/ui';
import { TranslocoDirective } from '@jsverse/transloco';

@Component({
	selector: 'lib-step-p16-parrilla-precios',
	imports: [
		BalButton,
		BalCard,
		BalCardContent,
		BalCheckbox,
		BalIcon,
		BalNotification,
		BalSelect,
		BalSelectOption,
		GuardarPresupuestoComponent,
		TranslocoDirective
	],
	templateUrl: './step-p16-parrilla-precios.component.html',
	styleUrl: './step-p16-parrilla-precios.component.scss'
})
export class StepP16ParrillaPreciosComponent implements OnInit {
	protected readonly modalidadesService = inject(P16ModalidadesService);
	private readonly contratacionStore = inject(ContratacionStore);
	private readonly coreStore = inject(CorePersistenceStore);
	private readonly generarProyectoService = inject(GenerarProyectoService);
	private readonly periodosCobroService = inject(P25PeriodosCobroService);
	private readonly navigation = inject(InsuranceNavigationService);
	private readonly router = inject(Router);
	private readonly route = inject(ActivatedRoute);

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
		this.modalidadesService.ejecutarCargaCompleta();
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
	}

	protected cambiarFranquicia(
		grupo: GrupoModalidades,
		event: BalEvents.BalSelectCustomEvent<string | string[] | undefined>
	): void {
		const codigo = event.detail;
		if (codigo && !Array.isArray(codigo)) {
			this.modalidadesService.seleccionarModalidadPorCodigo(grupo, codigo);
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

	protected literalFranquicia(modalidad: Modalidad): string {
		return modalidad.franquicia === 0
			? 'Todo riesgo sin franquicia'
			: `Todo riesgo con franquicia ${this.formatearPrecio(modalidad.franquicia ?? 0)}`;
	}

	protected importeMostrado(modalidad: Modalidad): number {
		return this.esPeriodoAnual() ? modalidad.primaTotal : modalidad.primerRecibo;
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
