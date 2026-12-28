import { Component, computed, effect, inject, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
	DsButton,
	DsCheckbox,
	DsCheckboxGroup,
	DsDatepicker,
	DsHeading,
	DsInput,
	DsSelect,
	DsSelectOption
} from '@helvetia-design/angular';
import type {
	DsCheckboxCustomEvent,
	DsDatepickerCustomEvent,
	DsInputCustomEvent,
	DsSelectCustomEvent
} from '@helvetia-design/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { InsuranceNavigationService } from '@mnv-autos-clientes/core';
import {
	ContratacionStore,
	VehiculoStore,
	CorePersistenceStore,
	AutoInsuranceState,
	isDatosBancariosValidos,
	CotizacionService,
	getPrecioMostradoModalidad,
	P25PeriodosCobroService,
	P25FormasPagoService,
	ContratarService
} from '@mnv-autos-clientes/data';
import { VehiclePriceSummaryComponent, HelpPopoverComponent } from '@mnv-autos-clientes/ui';

@Component({
	selector: 'lib-step-p25-datos-bancarios',
	imports: [
		DsButton,
		DsCheckbox,
		DsCheckboxGroup,
		DsDatepicker,
		DsHeading,
		DsInput,
		DsSelect,
		DsSelectOption,
		HelpPopoverComponent,
		TranslocoDirective,
		VehiclePriceSummaryComponent
	],
	templateUrl: './step-p25-datos-bancarios.component.html',
	host: { class: 'w-full' }
})
export class StepP25DatosBancariosComponent implements OnInit {
	protected readonly contratacionStore = inject(ContratacionStore);
	protected readonly vehiculoStore = inject(VehiculoStore);
	private readonly coreStore = inject(CorePersistenceStore);
	private readonly navigation = inject(InsuranceNavigationService);
	private readonly router = inject(Router);
	private readonly cotizacionService = inject(CotizacionService);
	private readonly periodosCobroService = inject(P25PeriodosCobroService);
	private readonly formasPagoService = inject(P25FormasPagoService);
	private readonly contratarService = inject(ContratarService);

	protected readonly fechaEfecto = signal(this.contratacionStore.state().fechaEfectoPoliza ?? this.fechaHoy());
	protected readonly titular = signal(this.contratacionStore.state().titularCuentaBancaria ?? '');
	protected readonly iban = signal(this.contratacionStore.state().iban ?? '');
	protected readonly informacionContractualAceptada = signal(
		this.contratacionStore.state().aceptaciones?.informacionContractualAceptada ?? false
	);
	protected readonly metodoPago = signal(
		this.contratacionStore.state().metodoPago === 'CUENTA_BANCARIA'
			? 'BANC'
			: (this.contratacionStore.state().metodoPago ?? '')
	);
	protected readonly metodoPrimerPago = signal(this.contratacionStore.state().metodoPrimerPago ?? '');
	protected readonly primerPagoDiferente = signal(Boolean(this.contratacionStore.state().metodoPrimerPago));
	protected readonly mostrarErrores = signal(false);
	protected readonly periodicidadSeleccionada = signal(this.contratacionStore.state().periodicidadPago ?? '');
	protected readonly recalculando = signal(false);
	protected readonly contratando = signal(false);
	protected readonly requiereRecalculo = signal(false);
	private readonly periodicidadTarificada = signal(
		this.contratacionStore.state().cotizacion?.datosCotizacion.codigoPeriodicidad ?? ''
	);

	protected readonly modalidad = computed(() => this.contratacionStore.state().modalidadSeleccionada ?? null);
	protected readonly precio = computed(() => getPrecioMostradoModalidad(this.modalidad(), this.contratacionStore.state()));
	protected readonly titularInvalido = computed(() => this.mostrarErrores() && !this.titular().trim());
	protected readonly ibanInvalido = computed(() => this.mostrarErrores() && !this.esIbanValido(this.iban()));
	protected readonly fechaInvalida = computed(() => this.mostrarErrores() && !this.fechaEfecto());
	protected readonly contractualInvalida = computed(
		() => this.mostrarErrores() && !this.informacionContractualAceptada()
	);
	protected readonly periodosCobro = this.periodosCobroService.periodosCobro;
	protected readonly formasPago = this.formasPagoService.formasPago;
	protected readonly formasPagoCargadas = this.formasPagoService.cargado;
	protected readonly opcionMetodoPago = computed(() =>
		this.formasPago().sucesivos.find((opcion) => opcion.codigo === this.metodoPago())
	);
	protected readonly opcionMetodoPrimerPago = computed(() =>
		this.formasPago().primerRecibo.find((opcion) => opcion.codigo === this.metodoPrimerPago())
	);
	protected readonly esCuentaBancaria = computed(() => {
		const codigo = this.metodoPago().trim().toUpperCase();
		const descripcion = this.opcionMetodoPago()?.descripcion.trim().toUpperCase() ?? '';
		return (
			codigo === 'BANC' ||
			codigo === 'CUENTA_BANCARIA' ||
			codigo.includes('DOMICIL') ||
			codigo.includes('CUENTA') ||
			descripcion.includes('DOMICILI') ||
			descripcion.includes('CUENTA')
		);
	});
	protected readonly tituloMetodoPago = computed(
		() => this.opcionMetodoPago()?.descripcion ?? ''
	);
	protected readonly mostrarPrimerPago = computed(
		() => this.esCuentaBancaria() && this.formasPago().primerRecibo.length > 0
	);
	protected readonly mostrarSelectorFraccionamiento = computed(() => this.periodosCobro().length > 1);

	constructor() {
		effect(() => {
			if (!this.formasPagoCargadas()) return;
			const opcionesSucesivos = this.formasPago().sucesivos;
			if (!opcionesSucesivos.length) {
				this.metodoPago.set('');
				this.primerPagoDiferente.set(false);
				this.metodoPrimerPago.set('');
				return;
			}

			const metodoActual = this.metodoPago();
			const metodoDisponible = opcionesSucesivos.some((opcion) => opcion.codigo === metodoActual);
			if (!metodoDisponible) this.metodoPago.set(opcionesSucesivos[0].codigo);
		});

		effect(() => {
			const periodosCobro = this.periodosCobro();
			if (!periodosCobro.length || this.periodicidadSeleccionada()) return;

			const codigoTarificado = this.periodicidadTarificada();
			const codigoInicial = periodosCobro.some((periodo) => periodo.codigo === codigoTarificado)
				? codigoTarificado
				: periodosCobro[0].codigo;
			this.periodicidadSeleccionada.set(codigoInicial);
			this.contratacionStore.guardarPeriodicidadPago(codigoInicial);
		});

		effect(() => {
			if (!this.formasPagoCargadas()) return;
			if (!this.esCuentaBancaria() || !this.formasPago().primerRecibo.length) {
				this.primerPagoDiferente.set(false);
				this.metodoPrimerPago.set('');
			} else if (
				this.metodoPrimerPago() &&
				!this.formasPago().primerRecibo.some((opcion) => opcion.codigo === this.metodoPrimerPago())
			) {
				this.primerPagoDiferente.set(false);
				this.metodoPrimerPago.set('');
			}
		});
	}

	ngOnInit(): void {
		this.periodosCobroService.cargarPeriodosCobro();
		this.formasPagoService.cargarFormasPago();
	}

	protected actualizarFecha(event: DsDatepickerCustomEvent<string | null>): void {
		this.fechaEfecto.set(event.detail ?? '');
	}
	protected actualizarTitular(event: DsInputCustomEvent<string | null>): void {
		this.titular.set(event.detail ?? '');
	}
	protected actualizarIban(event: DsInputCustomEvent<string | null>): void {
		this.iban.set((event.detail ?? '').replace(/\s/g, '').toUpperCase());
	}
	protected actualizarInformacionContractual(event: DsCheckboxCustomEvent<boolean>): void {
		this.informacionContractualAceptada.set(Boolean(event.detail));
	}
	protected actualizarMetodoPago(
		event: DsSelectCustomEvent<string | string[] | null>
	): void {
		const codigo = event.detail;
		if (!codigo || Array.isArray(codigo)) return;
		this.metodoPago.set(codigo);
		if (!this.esCuentaBancaria()) {
			this.primerPagoDiferente.set(false);
			this.metodoPrimerPago.set('');
		}
	}
	protected actualizarPrimerPagoDiferente(event: DsCheckboxCustomEvent<boolean>): void {
		const seleccionado = Boolean(event.detail);
		this.primerPagoDiferente.set(seleccionado);
		if (!seleccionado) this.metodoPrimerPago.set('');
	}
	protected actualizarMetodoPrimerPago(
		event: DsSelectCustomEvent<string | string[] | null>
	): void {
		const codigo = event.detail;
		this.metodoPrimerPago.set(!codigo || Array.isArray(codigo) ? '' : codigo);
	}
	protected volver(): void {
		this.navigation.back();
	}

	protected actualizarPeriodicidadPago(
		event: DsSelectCustomEvent<string | string[] | null>
	): void {
		const codigo = event.detail;
		if (!codigo || Array.isArray(codigo) || codigo === this.periodicidadSeleccionada()) return;

		this.periodicidadSeleccionada.set(codigo);
		this.contratacionStore.guardarPeriodicidadPago(codigo);
		this.requiereRecalculo.set(codigo !== this.periodicidadTarificada());
	}

	protected contratar(): void {
		if (this.requiereRecalculo()) {
			this.recalcular();
			return;
		}

		this.mostrarErrores.set(true);
		this.guardarDatos();

		if (
			(this.formasPago().sucesivos.length > 0 && !this.metodoPago()) ||
			!isDatosBancariosValidos(this.getFormData()) ||
			(this.primerPagoDiferente() && !this.metodoPrimerPago())
		)
			return;

		this.emitirContratacion();
	}

	private recalcular(): void {
		if (this.recalculando()) return;

		const modalidadActual = this.modalidad();
		if (!modalidadActual) return;

		this.recalculando.set(true);
		this.cotizacionService.cotizar({ cotizacionCompleta: false }).subscribe({
			next: (cotizacion) => {
				const escenario = cotizacion.escenarios.find((item) => item.codigo === modalidadActual.codigo);
				if (escenario) {
					this.contratacionStore.confirmarModalidadSeleccionada({
						...modalidadActual,
						primaTotal: escenario.primaTotal,
						primerRecibo: escenario.primerRecibo,
						restoRecibos: escenario.restoRecibos,
						coberturasIncluidas: escenario.coberturasObligatorias,
						coberturasOpcionales: escenario.coberturasOpcionales
					});
				}
				this.periodicidadTarificada.set(this.periodicidadSeleccionada());
				this.requiereRecalculo.set(false);
				this.recalculando.set(false);
			},
			error: () => this.recalculando.set(false)
		});
	}

	private emitirContratacion(): void {
		if (this.contratando()) return;

		this.contratando.set(true);
		this.contratarService.contratar().subscribe({
			next: () => {
				this.contratando.set(false);
				// El endpoint ya ha persistido la respuesta en ContratacionStore. La ruta
				// directa evita depender del paso en memoria de la navegación genérica.
				void this.router.navigate(['/autos/resumen']);
			},
			error: () => {
				this.contratando.set(false);
				this.contratacionStore.guardarErrorContratacion();
				void this.router.navigate(['/autos/resumen']);
			}
		});
	}

	protected tituloVehiculo(): string {
		const vehiculoData = this.vehiculoStore.state();
		const version = vehiculoData.versionSeleccionada;
		return version
			? `${version.marca.nombre} ${version.modelo.nombre}`
			: [vehiculoData.marcaSeleccionada?.nombre, vehiculoData.modeloSeleccionado?.nombre].filter(Boolean).join(' ') ||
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

	private guardarDatos(): void {
		this.contratacionStore.guardarDatosPagoContratacion(
			this.fechaEfecto(),
			this.titular().trim(),
			this.iban(),
			this.informacionContractualAceptada(),
			this.metodoPago(),
			this.primerPagoDiferente() ? this.metodoPrimerPago() : undefined,
			this.opcionMetodoPago()?.descripcion,
			this.primerPagoDiferente() ? this.opcionMetodoPrimerPago()?.descripcion : undefined
		);
	}

	private getFormData(): AutoInsuranceState {
		const baseSnapshot = this.coreStore.globalSnapshot();
		return {
			...baseSnapshot,
			contratacion: {
				...baseSnapshot.contratacion,
				fechaEfectoPoliza: this.fechaEfecto(),
				titularCuentaBancaria: this.titular().trim(),
				iban: this.iban(),
				metodoPago: this.esCuentaBancaria() ? 'BANC' : this.metodoPago(),
				aceptaciones: {
					...baseSnapshot.contratacion?.aceptaciones,
					privacidadContratacionAceptada: this.informacionContractualAceptada(),
					informacionContractualAceptada: this.informacionContractualAceptada()
				}
			}
		};
	}

	private esIbanValido(iban: string): boolean {
		const valor = iban.replace(/\s/g, '');
		if (!/^ES\d{22}$/.test(valor)) return false;
		let resto = 0;
		for (const caracter of `${valor.slice(4)}${valor.slice(0, 4)}`) {
			const digitos = /[A-Z]/.test(caracter) ? String(caracter.charCodeAt(0) - 55) : caracter;
			for (const digito of digitos) resto = (resto * 10 + Number(digito)) % 97;
		}
		return resto === 1;
	}

	private fechaHoy(): string {
		return new Date().toISOString().slice(0, 10);
	}
}
