import { Component, computed, input, output } from "@angular/core";
import {
    BalButton,
    BalButtonGroup,
    BalCard,
    BalField,
    BalFieldControl,
    BalFieldLabel,
    BalFieldMessage,
    BalHeading,
    BalInput,
    BalSelect,
    BalSelectOption
} from "@baloise/ds-angular";
import { TranslocoDirective } from "@jsverse/transloco";

import { DropdownOption, SeguroAnteriorState } from "@mnv-autos/shared";

@Component({
    selector: 'lib-seguro-anterior',
    standalone: true,
    imports: [
        BalButton,
        BalButtonGroup,
        BalHeading,
        BalCard,
        BalInput,
        BalField,
        BalFieldLabel,
        BalFieldControl,
        BalFieldMessage,
        BalSelect,
        BalSelectOption,
        TranslocoDirective,
    ],
    templateUrl: './seguro-anterior.component.html',
    styleUrl: './seguro-anterior.component.scss'
})
export class SeguroAnteriorComponent {

    readonly state = input.required<SeguroAnteriorState>();
    readonly stateChange = output<SeguroAnteriorState>();

    readonly aseguradoras = input<DropdownOption[]>([]);
    readonly aniosAsegurado = input<DropdownOption[]>([]);
    readonly numeroSiniestros = input<DropdownOption[]>([]);

    readonly precotizado = input<boolean>(false);

    readonly polizaValida = computed(() =>
        /^\d{5}$/.test(this.state().digitosPoliza)
    );

    onClick(seguroAnterior: boolean) {
        if (seguroAnterior) {
            this.stateChange.emit({
                ...this.state(),
                seguroAnterior,
            })
        } else {
            this.stateChange.emit({
                ...this.state(),
                seguroAnterior,
                aseguradoraId: '',
                aniosAsegurado: '',
                siniestros: '',
                digitosPoliza: '',
            })
        }
    }

    onSelectChange(ev: CustomEvent, field: 'aseguradoraId' | 'aniosAsegurado' | 'siniestros') {
        this.stateChange.emit({
            ...this.state(),
            [field]: String(ev.detail)
        })
    }

    onInputChange(ev: CustomEvent) {
        this.stateChange.emit({
            ...this.state(),
            digitosPoliza: String(ev.detail)
        })
    }
}