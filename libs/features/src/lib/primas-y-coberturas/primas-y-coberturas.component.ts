import { Component, computed, inject, OnInit } from '@angular/core';
import { COMPARATIVA_TAB_VALUE, PrimasYCoberturasStore } from '@mnv-autos/data';
import { ModalidadesComponent } from './sections/modalidades/modalidades.component';
import { CoberturasOpcionalesComponent } from './sections/coberturas-opcionales/coberturas-opcionales.component';
import { FraccionamientoComponent } from './sections/fraccionamiento/fraccionamiento.component';
import { OtrasOpcionesComponent } from './sections/otras-opciones/otras-opciones.component';
import { BalSnackbar } from '@baloise/ds-angular';

@Component({
    selector: 'lib-primas-y-coberturas',
    standalone: true,
    imports: [BalSnackbar, ModalidadesComponent, CoberturasOpcionalesComponent, FraccionamientoComponent, OtrasOpcionesComponent],
    templateUrl: './primas-y-coberturas.component.html',
    styleUrl: './primas-y-coberturas.component.scss'
})
export class PrimasYCoberturasComponent implements OnInit {
    protected readonly store = inject(PrimasYCoberturasStore);

    readonly COMPARATIVA_TAB_VALUE = COMPARATIVA_TAB_VALUE;

    readonly coberturasOpcionales = computed(() => {
        const grupoSeleccionado = this.store.modalidadesAgrupadas().find(g =>
            g.codigo === this.store.grupoSeleccionado()
        );

        const escenarioSeleccionado = grupoSeleccionado?.escenarios.find(e =>
            e.codigo === this.store.escenarioSeleccionado()
        )

        return escenarioSeleccionado?.coberturasOpcionales ?? [];
    });

    ngOnInit(): void {
        this.store.cargarCampos();
        this.store.cotizar();
    }

}