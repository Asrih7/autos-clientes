import { Component, inject, OnInit } from '@angular/core';
import { IntervinientesComponent, SeguroAnteriorComponent, AltaComponent } from "@mnv-autos/ui";
import { ConductoresStore } from '@mnv-autos/data';

@Component({
    selector: 'lib-conductores',
    standalone: true,
    imports: [IntervinientesComponent, SeguroAnteriorComponent, AltaComponent],
    templateUrl: './conductores.component.html',
    styleUrl: './conductores.component.scss'
})
export class ConductoresComponent implements OnInit {
    protected readonly store = inject(ConductoresStore);

    ngOnInit(): void {
        this.store.cargarCamposConfig();
        this.store.cargarPaises();
        this.store.cargarAseguradoras();
        this.store.cargarAniosAsegurado();
        this.store.cargarNumeroSiniestros();
    }

}