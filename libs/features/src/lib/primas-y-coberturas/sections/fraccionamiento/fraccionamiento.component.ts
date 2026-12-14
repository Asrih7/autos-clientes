import { Component, computed, effect, input, output, signal } from "@angular/core";
import { BalCard, BalHeading, BalSelect, BalSelectOption, BalSnackbar, BalSpinner } from "@baloise/ds-angular";
import { TranslocoDirective } from "@jsverse/transloco";
import { DropdownOption } from '@mnv-autos/shared';

@Component({
    selector: 'lib-fraccionamiento',
    standalone: true,
    imports: [
        BalCard,
        BalHeading,
        BalSelect,
        BalSelectOption,
        BalSpinner,
        BalSnackbar,
        TranslocoDirective,
    ],
    templateUrl: './fraccionamiento.component.html',
    styleUrl: './fraccionamiento.component.scss'
})
export class FraccionamientoComponent {
    readonly loadingCotizar = input<boolean>(true);
    readonly areModalidadesLoaded = input<boolean>(false);

    // Lista con valores posibles
    readonly periodosCobro = input.required<DropdownOption[]>();

    // Valor guardado en store
    readonly _fraccionamiento = input.required<DropdownOption>();

    // Valor local
    readonly fraccionadoSeleccionado = signal<string>("");

    readonly recalcular = output<DropdownOption>();
    readonly diferencias = output<boolean>();

    readonly areDiffs = computed(() =>
        this._fraccionamiento().value !== this.fraccionadoSeleccionado()
    )

    constructor() {
        effect(() => {
            this.fraccionadoSeleccionado.set(this._fraccionamiento().value);
        });

        effect(() => {
            this.diferencias.emit(this.areDiffs());
        })
    }

    cambiarFraccionado(ev: CustomEvent) {
        this.fraccionadoSeleccionado.set(ev.detail);
    }

    aplicarFraccionado() {
        const fraccionamiento = {
            value: this.fraccionadoSeleccionado(),
            label: this.periodosCobro().find(f => f.value === this.fraccionadoSeleccionado())?.label || ''
        }
        this.recalcular.emit(fraccionamiento);
    }
}