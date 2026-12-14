import { Component, computed, effect, input, output, signal } from "@angular/core";
// import { CurrencyPipe, registerLocaleData } from "@angular/common";
// import localeEs from '@angular/common/locales/es';
import { BalButton, BalCard, BalCheckbox, BalCheckboxGroup, BalHeading, BalSnackbar, BalSpinner, BalStack } from "@baloise/ds-angular";
import { TranslocoDirective } from "@jsverse/transloco";
import { Escenario } from "@mnv-autos/data";

// registerLocaleData(localeEs);

@Component({
    selector: 'lib-coberturas-opcionales',
    standalone: true,
    imports: [
        BalCard,
        BalHeading,
        BalCheckboxGroup,
        BalCheckbox,
        BalButton,
        BalSpinner,
        BalSnackbar,
        BalStack,
        // CurrencyPipe,
        TranslocoDirective,
    ],
    templateUrl: './coberturas-opcionales.component.html',
    styleUrl: './coberturas-opcionales.component.scss'
})
export class CoberturasOpcionalesComponent {
    readonly loadingCotizar = input<boolean>(true);
    readonly descripcion = input.required<string>();

    // Valor guardado en la store
    readonly _coberturas = input.required<Escenario['coberturasOpcionales']>();

    // Valor local
    readonly coberturas = signal<Escenario['coberturasOpcionales']>([]);

    readonly recalcular = output<Escenario['coberturasOpcionales']>();
    readonly diferencias = output<boolean>();

    readonly areDiffs = computed(() => {
        return this._coberturas().some(o => {
            // Busca la misma cobertura en el estado editable local
            const actual = this.coberturas().find(
                a => a.codigo === o.codigo
            );

            // Hay cambios cuando una cobertura desaparece o cuando
            // se modifica su indicador de contratación.
            return !actual || actual.contratada !== o.contratada;
        });
    });

    constructor() {
        effect(() => {
            this.coberturas.set(
                this._coberturas().map(c => ({ ...c }))
            );
        });

        effect(() => {
            this.diferencias.emit(this.areDiffs());
        })
    }

    seleccionCobertura(codigo: string, ev: CustomEvent): void {
        const checked = !!ev.detail;

        this.coberturas.update(cobertura =>
            cobertura.map(c =>
                c.codigo === codigo
                    ? { ...c, contratada: checked }
                    : c
            )
        );
    }

    actualizarCoberturas(): void {
        this.recalcular.emit(this.coberturas());
    }
}