import { Component, computed, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { BalButton } from '@baloise/ds-angular';
import { InsuranceFlowService } from '@mnv-autos/core';
import {
	ConfirmacionContratacionStore,
	ConfiguracionTransversalStore,
	DatosContratacionStore,
	GlobalInsuranceStore,
	PaisesStore,
	mapToResumenViewData,
	EmisionContratarStore,
	ResumenViewData,
	TuClienteStore
} from '@mnv-autos/data';
import {
	balBrandIconAccidentInsuranceForEmployeesPurple,
	balBrandIconAvatarMenPurple,
	balBrandIconCardsPurple,
	balBrandIconCarPurple,
	balBrandIconCreditCardPurple,
	balBrandIconCurrentAccountPurple,
	balBrandIconEmployeesPurple,
	balBrandIconInsurancesPurple,
	balBrandIconMobilePaymentDebitCreditCardPurple,
	balBrandIconPayoutHowPurple
} from '@baloise/ds-brand-icons';
import { ResumenDataBlocksComponent } from './sections/resumen-data-blocks/resumen-data-blocks.component';
import { ResumenDetallesComponent } from './sections/resumen-detalles/resumen-detalles.component';
import { ResumenPagoFormComponent } from './sections/resumen-pago-form/resumen-pago-form.component';
import type {
	OpcionMetodoPago,
	PrimerMetodoPago,
	RestoMetodoPago
} from './sections/resumen-pago-form/resumen-pago-form.component';

@Component({
	selector: 'lib-produccion-resumen',
	imports: [
		ReactiveFormsModule,
		ResumenDataBlocksComponent,
		ResumenDetallesComponent,
		ResumenPagoFormComponent,
		BalButton
	],
	templateUrl: './resumen.component.html',
	styleUrl: './resumen.component.scss'
})
export class ResumenComponent {
	private readonly fb = inject(NonNullableFormBuilder);
	private readonly router = inject(Router);
	private readonly destroyRef = inject(DestroyRef);
	protected readonly emisionContratarStore = inject(EmisionContratarStore);
	private readonly confirmacionStore = inject(ConfirmacionContratacionStore);
	protected readonly globalStore = inject(GlobalInsuranceStore);
	private readonly paisesStore = inject(PaisesStore);
	protected readonly transversalStore = inject(ConfiguracionTransversalStore);
	protected readonly flowService = inject(InsuranceFlowService);
	private readonly datosContratacionStore = inject(DatosContratacionStore);
	private readonly clienteStore = inject(TuClienteStore);

	protected insuranceIcon = balBrandIconInsurancesPurple;
	protected clienteIcon = balBrandIconAvatarMenPurple;
	protected vehiculoIcon = balBrandIconCarPurple;
	protected beneficiariosIcon = balBrandIconAccidentInsuranceForEmployeesPurple;
	protected intervinientesIcon = balBrandIconEmployeesPurple;
	protected primasCoberturasIcon = balBrandIconPayoutHowPurple;
	protected readonly opcionesResto: readonly OpcionMetodoPago<RestoMetodoPago>[] = [
		{
			codigo: 'DOMICILIACION',
			labelKey: 'pago.opciones.domiciliacion',
			iconSvg: balBrandIconMobilePaymentDebitCreditCardPurple
		},
		{ codigo: 'TARJETA', labelKey: 'pago.opciones.tarjeta', iconSvg: balBrandIconCreditCardPurple }
	];
	protected readonly opcionesPrimerPago: readonly OpcionMetodoPago<PrimerMetodoPago>[] = [
		{ codigo: 'TARJETA', labelKey: 'pago.opciones.tarjeta', iconSvg: balBrandIconCreditCardPurple },
		{ codigo: 'BIZUM', labelKey: 'pago.opciones.bizum', iconSvg: balBrandIconCurrentAccountPurple },
		{ codigo: 'OTROS', labelKey: 'pago.opciones.otros', iconSvg: balBrandIconCardsPurple }
	];

	protected readonly tomador = this.clienteStore.tomador();

	protected resumenForm = this.fb.group({
		recibirDomicilio: [false],
		metodoPago: this.fb.control<RestoMetodoPago>(this.opcionesResto[0].codigo, Validators.required),
		primerPagoDiferente: [false],
		metodoPrimerPago: this.fb.control<PrimerMetodoPago | ''>({ value: '', disabled: true }, Validators.required),
		iban: ['', [Validators.required, Validators.pattern(/^ES\d{22}$/)]],
		titularNombre: [this.tomador.nombre ?? '', Validators.required],
		titularPrimerApellido: [this.tomador.primerApellido ?? '', Validators.required],
		titularSegundoApellido: [this.tomador.segundoApellido ?? ''],
		aceptaTerminos: [false, Validators.requiredTrue]
	});

	protected readonly metodoResto = toSignal(this.resumenForm.controls.metodoPago.valueChanges, {
		initialValue: this.resumenForm.controls.metodoPago.value
	});
	protected readonly primerPagoDiferente = toSignal(this.resumenForm.controls.primerPagoDiferente.valueChanges, {
		initialValue: this.resumenForm.controls.primerPagoDiferente.value
	});
	protected readonly metodoPrimerPago = toSignal(this.resumenForm.controls.metodoPrimerPago.valueChanges, {
		initialValue: this.resumenForm.controls.metodoPrimerPago.value
	});
	protected readonly restoDomiciliado = computed(() => this.metodoResto() === 'DOMICILIACION');
	protected readonly mostrarAvisoPago = computed(
		() =>
			this.metodoResto() === 'TARJETA' ||
			(this.primerPagoDiferente() && (this.metodoPrimerPago() === 'TARJETA' || this.metodoPrimerPago() === 'BIZUM'))
	);

	constructor() {
		const {
			metodoPago,
			primerPagoDiferente,
			metodoPrimerPago,
			iban,
			titularNombre,
			titularPrimerApellido,
			titularSegundoApellido
		} = this.resumenForm.controls;

		metodoPago.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((metodo) => {
			if (metodo === 'DOMICILIACION') {
				iban.setValidators([Validators.required, Validators.pattern(/^ES\d{22}$/)]);
				titularNombre.setValidators(Validators.required);
				titularPrimerApellido.setValidators(Validators.required);
				[iban, titularNombre, titularPrimerApellido].forEach((control) => control.updateValueAndValidity());
				primerPagoDiferente.enable();
			} else {
				[iban, titularNombre, titularPrimerApellido, titularSegundoApellido].forEach((control) => {
					control.clearValidators();
					control.reset('');
				});
				primerPagoDiferente.setValue(false);
				primerPagoDiferente.disable();
			}
		});

		primerPagoDiferente.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((diferente) => {
			if (diferente) {
				metodoPrimerPago.enable();
			} else {
				metodoPrimerPago.reset('');
				metodoPrimerPago.disable();
			}
		});
	}

	protected readonly viewData = computed<ResumenViewData>(() => {
		return mapToResumenViewData(
			this.globalStore['clienteStore'].state(),
			this.globalStore['vehiculosStore'].state(),
			this.globalStore['conductoresStore'].state(),
			this.globalStore['primasYCoberturasStore'].state(),
			this.paisesStore.options(),
			this.datosContratacionStore.state()
		);
	});

	protected onEditarSeccion(stepRoute: string): void {
		this.router.navigate([`/${stepRoute}`]);
	}

	protected onPasoAnterior(): void {
		this.router.navigate(['/produccion/datos-contratacion']);
	}

	protected onProcesarPago(): void {
		// Prevent processing if the form is invalid or another request is currently in-flight
		if (this.resumenForm.invalid || this.primerPagoDiferente() || this.emisionContratarStore.state().isSubmitting)
			return;

		const formValues = this.resumenForm.getRawValue();
		const transversalSnapshot = this.transversalStore.datosConfiguracionTransversal();
		if (!transversalSnapshot) return;

		this.emisionContratarStore.procesarContratacion(
			{ metodoPago: formValues.metodoPago, iban: formValues.iban },
			transversalSnapshot,
			(response) => {
				this.confirmacionStore.guardarRespuesta(response, formValues.recibirDomicilio);
				this.emisionContratarStore.clear();
				this.globalStore.clearSessionAfterPurchase();
				this.transversalStore.clear();
				this.resumenForm.reset();
				void this.router.navigate(['/confirmacion']);
			}
		);
	}
}
