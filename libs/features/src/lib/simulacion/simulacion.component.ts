import { Component, computed, effect, inject, OnDestroy, OnInit } from "@angular/core";
import { TranslocoDirective } from "@jsverse/transloco";
import { ConfiguracionTransversalStore, GlobalInsuranceStore, SimulacionStore, FLUJO_BUSQUEDA } from "@mnv-autos/data";
import { DropdownOption, NATIONALITIES, TipoFlujoVehiculo } from "@mnv-autos/shared";
import { AvisoNoEncontradoComponent, BusquedaVehiculoComponent, ClienteBusquedaComponent, ConfirmacionVersionComponent, DetalleVehiculoComponent, IntervinientesComponent, SeguroAnteriorComponent, AltaComponent } from "@mnv-autos/ui";
import { BalButton, BalHeading, BalModalService, BalSpinner } from "@baloise/ds-angular";
import { DatosClienteComponent } from "./sections/datos-cliente/datos-cliente.component";
import { AccesoriosAdicionalesComponent } from "./sections/accesorios-adicionales/accesorios-adicionales.component";
import { Router } from "@angular/router";

@Component({
    selector: 'lib-simulacion',
    imports: [
        BalHeading,
        BalSpinner,
        BalButton,

        ClienteBusquedaComponent,
        DatosClienteComponent,
        BusquedaVehiculoComponent,
        ConfirmacionVersionComponent,
        DetalleVehiculoComponent,
        AccesoriosAdicionalesComponent,
        IntervinientesComponent,
        SeguroAnteriorComponent,
        AltaComponent,

        TranslocoDirective
    ],
    templateUrl: './simulacion.component.html',
    styleUrl: './simulacion.component.scss',
})
export class SimulacionComponent implements OnInit, OnDestroy {
    readonly store = inject(SimulacionStore);
    private readonly router = inject(Router);
    private readonly configStore = inject(ConfiguracionTransversalStore);
    private readonly globalStore = inject(GlobalInsuranceStore);
    private readonly modalService = inject(BalModalService);
    private handingOffToPrimas = false;

    protected nationalities = NATIONALITIES as DropdownOption[];
    protected readonly FLUJO_BUSQUEDA = FLUJO_BUSQUEDA;

    constructor() {
        effect(async () => {
            const noEncontrado = this.store.clienteNoEncontrado();
            if (!noEncontrado) {
                return;
            }

            const modalElement = await this.modalService.create({
                component: AvisoNoEncontradoComponent,
                backdropDismiss: false
            });

            await modalElement.present();

            const { data } = await modalElement.onDidDismiss<{ action: 'RETRY' | 'MANUAL' }>();

            if (data?.action === 'RETRY') {
                this.store.resetClienteAfterFailedSearch();
            } else if (data?.action === 'MANUAL') {
                this.store.activarCompletarDatosManual(noEncontrado.documentoBusqueda, noEncontrado.tipoDocumento);
            }

            this.store.consumirClienteNoEncontrado();
        });
    }

    ngOnInit(): void {
        this.globalStore.setOperationalMode('SIMULACION');

        this.configStore.inicializarConfiguracionGlobal({
            lineaNegocio: 'AU02',
            codigoMediador: '323232',
            combinacionComercial: 'A1C001',
            precotizado: true
        });

        this.store.precargarMarcasModelosVersiones();
        this.store.cargarAniosAsegurado();
        this.store.cargarNumeroSiniestros();
    }

    protected readonly despliegaVersiones = computed<boolean>(() => {
        const state = this.store.stateVehiculo();
        const viaBusquedaFiltro = !!(state.matricula || state.bastidor) && state.versionesDisponibles.length > 0;
        const viaSeleccionManual = !!state.modeloSeleccionado?.id;

        return viaBusquedaFiltro || viaSeleccionManual;
    });

    protected handleTabBusqueda(tipoFlujo: TipoFlujoVehiculo): void {
        this.store.clearCatalogsAndSelections('TAB');
        this.store.updateDataVehiculo({ tipoFlujo });

        if (tipoFlujo === 'MANUAL') {
            this.store.vehiculoCatalogoStore.cargarMarcas();
        }
    }

    protected verSimulacion(): void {
        if (this.store.isComplete()) {
            // Staying inside the simulation workflow: keep the SIMULACION mode for the primas step.
            this.handingOffToPrimas = true;
            this.router.navigate(['/primas-y-coberturas']);
        }
    }

    ngOnDestroy(): void {
        if (!this.handingOffToPrimas) {
            this.globalStore.setOperationalMode('COTIZACION');
        }
    }
}