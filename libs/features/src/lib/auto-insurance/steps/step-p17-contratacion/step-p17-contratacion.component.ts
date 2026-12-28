import { AfterViewInit, Component, computed, effect, ElementRef, inject, signal, viewChildren } from '@angular/core';
import { DsButton, DsHeading, DsInput, DsNotification } from '@helvetia-design/angular';
import type { DsInputCustomEvent } from '@helvetia-design/core';
import { InsuranceNavigationService } from '@mnv-autos-clientes/core';
import {
	ContratacionStore,
	CorePersistenceStore,
	GenerarProyectoService,
	getPrecioMostradoModalidad,
	P17PolizaActualService,
	P6VersionesService,
	VehiculoStore
} from '@mnv-autos-clientes/data';
import { VehiclePriceSummaryComponent, GuardarPresupuestoComponent, HelpPopoverComponent } from '@mnv-autos-clientes/ui';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';

@Component({
	selector: 'lib-step-p17-contratacion',
	imports: [
		DsButton,
		DsHeading,
		DsInput,
		DsNotification,
		HelpPopoverComponent,
		TranslocoDirective,
		VehiclePriceSummaryComponent,
		GuardarPresupuestoComponent
	],
	templateUrl: './step-p17-contratacion.component.html',
	host: { class: 'w-full' }
})
export class StepP17ContratacionComponent implements AfterViewInit {
	private readonly contratacionStore = inject(ContratacionStore);
	private readonly vehiculoStore = inject(VehiculoStore);
	private readonly coreStore = inject(CorePersistenceStore);

	private readonly navigation = inject(InsuranceNavigationService);
	private readonly polizaActualService = inject(P17PolizaActualService);
	private readonly generarProyectoService = inject(GenerarProyectoService);
	private readonly versionesService = inject(P6VersionesService);
	private readonly transloco = inject(TranslocoService);

	protected readonly digitosPoliza = signal<string[]>(this.inicializarDigitos());
	protected readonly requiereRecalculo = signal(false);
	protected readonly recalculando = signal(false);
	private readonly polizaTarificada = signal<string | null>(this.inicializarPolizaTarificada());
	protected readonly guardandoPresupuesto = signal(false);
	protected readonly presupuestoGuardado = computed(() => Boolean(this.contratacionStore.state().proyectoGuardado));
	protected readonly errorGuardarPresupuesto = signal(false);

	protected readonly poliza = computed(() => this.digitosPoliza().join(''));
	protected readonly error = computed(() => this.poliza().length > 0 && this.poliza().length !== 5);

	protected readonly modalidad = computed(() => this.contratacionStore.state().modalidadSeleccionada ?? null);
	protected readonly precio = computed(() => getPrecioMostradoModalidad(this.modalidad(), this.contratacionStore.state()));
	protected readonly emailPresupuesto = computed(() => this.coreStore.datosFormularioActivo().email);

	private readonly polizaInputs = viewChildren<unknown, ElementRef<HTMLDsInputElement>>('polizaInput', { read: ElementRef });

	constructor() {
		const metadata = this.coreStore.metadata();
		const vehiculoState = this.vehiculoStore.state();

		if (metadata.tipoFlujo === 'MANUAL' && vehiculoState.modeloSeleccionado?.id && !vehiculoState.versionSeleccionada) {
			this.versionesService.obtenerVersiones(String(vehiculoState.modeloSeleccionado.id));
		}

		effect(() => {
			const currentMeta = this.coreStore.metadata();
			const currentVehiculo = this.vehiculoStore.state();
			if (currentMeta.tipoFlujo !== 'MANUAL' || currentVehiculo.versionSeleccionada || !currentVehiculo.versionId)
				return;

			const version = this.versionesService
				.listadoVersiones()
				.find((item) => item.version.id === currentVehiculo.versionId);
			if (version) {
				this.vehiculoStore.confirmarVersionSeleccionada(version);
			}
		});
	}

	ngAfterViewInit(): void {
		if (!this.poliza()) this.enfocarDigito(0);
	}

	protected actualizarDigito(indice: number, event: DsInputCustomEvent<string | null>): void {
		const digito = (event.detail ?? '').replace(/\D/g, '').slice(-1);
		this.actualizarValor(indice, digito);
		if (digito && indice < 4) this.enfocarDigito(indice + 1);
		if (digito && indice === 4) this.enfocarBotonContinuar();
		if (!digito && indice > 0) this.enfocarDigito(indice - 1);
	}

	protected gestionarTecla(indice: number, event: KeyboardEvent): void {
		if ((event.key !== 'Backspace' && event.key !== 'Delete') || this.digitosPoliza()[indice] || indice === 0) return;

		event.preventDefault();
		this.actualizarValor(indice - 1, '');
		this.enfocarDigito(indice - 1);
	}

	protected alPerderFoco(): void {
		if (this.poliza().length !== 5 || this.polizaTarificada() === this.poliza()) return;

		this.requiereRecalculo.set(true);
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

	protected continuar(avanzarTrasRecalculo = false): void {
		if (this.error() || this.poliza().length !== 5 || this.recalculando()) return;

		if (this.requiereRecalculo() || this.polizaTarificada() !== this.poliza()) {
			this.recalcularPoliza(avanzarTrasRecalculo);
			return;
		}

		this.navigation.next();
	}

	protected volver(): void {
		this.navigation.back();
	}

	protected tituloVehiculo(): string | null {
		const vehiculoData = this.vehiculoStore.state();
		const versionManual = vehiculoData.versionSeleccionada;
		if (versionManual) return [versionManual.marca.nombre, versionManual.modelo.nombre].filter(Boolean).join(' ');

		const version =
			vehiculoData.busqueda?.versiones?.find((item) => item.version.id === vehiculoData.versionId);
		return (
			[version?.marca.nombre, version?.modelo.nombre].filter(Boolean).join(' ') ||
			[vehiculoData.marcaSeleccionada?.nombre, vehiculoData.modeloSeleccionado?.nombre].filter(Boolean).join(' ') ||
			null
		);
	}

	protected detalleVehiculo(): string {
		const metadata = this.coreStore.metadata();
		const vehiculoData = this.vehiculoStore.state();

		if (metadata.tipoFlujo === 'MANUAL') {
			const versionManual = this.versionSeleccionada();
			if (!versionManual) return '';

			const detalles = [
				versionManual.version.nombre,
				versionManual.cilindradaCc && `${versionManual.cilindradaCc}cc`,
				versionManual.potenciaCv && `${versionManual.potenciaCv}CV`,
				versionManual.numeroPuertas &&
					`${versionManual.numeroPuertas} ${this.transloco.translate('tarificacion.p17.doors')}`
			]
				.filter(Boolean)
				.join(', ');

			return versionManual.anioLanzamiento ? `${detalles} (${versionManual.anioLanzamiento})` : detalles;
		}

		const version =
			vehiculoData.busqueda?.versiones?.find((item) => item.version.id === vehiculoData.versionId);
		if (!version) return '';
		const detalles = [
			version.version.nombre,
			version.motorizacion.cilindradaCc && `${version.motorizacion.cilindradaCc}cc`,
			version.motorizacion.potenciaCv && `${version.motorizacion.potenciaCv}CV`,
			version.caracteristicas.numeroPuertas &&
				`${version.caracteristicas.numeroPuertas} ${this.transloco.translate('tarificacion.p17.doors')}`
		]
			.filter(Boolean)
			.join(', ');

		return version.comercial.anioLanzamiento ? `${detalles} (${version.comercial.anioLanzamiento})` : detalles;
	}

	protected matriculaVehiculo(): string | null {
		return this.vehiculoStore.matricula() ?? null;
	}

	private inicializarDigitos(): string[] {
		const ultimosDigitos = this.contratacionStore.state().ultimosDigitosPoliza;
		return Array.from({ length: 5 }, (_, indice) => ultimosDigitos?.[indice] ?? '');
	}

	private inicializarPolizaTarificada(): string | null {
		const ultimosDigitos = this.contratacionStore.state().ultimosDigitosPoliza;
		return ultimosDigitos?.length === 5 ? ultimosDigitos : null;
	}

	private versionSeleccionada() {
		const vehiculoData = this.vehiculoStore.state();
		return (
			vehiculoData.versionSeleccionada ??
			this.versionesService.listadoVersiones().find((version) => version.version.id === vehiculoData.versionId) ??
			null
		);
	}

	private actualizarValor(indice: number, valor: string): void {
		this.digitosPoliza.update((digitos) => digitos.map((actual, posicion) => (posicion === indice ? valor : actual)));
		this.polizaTarificada.set(null);

		const modalidadActual = this.modalidad();
		if (modalidadActual) {
			this.contratacionStore.guardarRecalculoPolizaContratacion(this.poliza(), modalidadActual);
		}
	}

	private recalcularPoliza(avanzarTrasRecalculo: boolean): void {
		if (this.recalculando()) return;

		const modalidad = this.modalidad();
		if (!modalidad) return;

		this.recalculando.set(true);
		this.polizaActualService.recalcular(modalidad, this.poliza()).subscribe({
			next: (modalidadRecalculada) => {
				this.contratacionStore.guardarRecalculoPolizaContratacion(this.poliza(), modalidadRecalculada);

				this.requiereRecalculo.set(false);
				this.polizaTarificada.set(this.poliza());
				this.recalculando.set(false);
				if (avanzarTrasRecalculo) this.navigation.next();
			},
			error: () => this.recalculando.set(false)
		});
	}

	private enfocarDigito(indice: number): void {
		requestAnimationFrame(() => void this.polizaInputs()?.[indice]?.nativeElement.setFocus());
	}

	private enfocarBotonContinuar(): void {
		requestAnimationFrame(() => (document.activeElement as HTMLElement | null)?.blur());
	}
}
