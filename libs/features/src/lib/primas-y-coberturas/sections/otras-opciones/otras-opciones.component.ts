import { Component, computed, effect, input, output, signal } from "@angular/core";
import { BalAccordion, BalAccordionDetails, BalAccordionSummary, BalAccordionTrigger, BalButton, BalCard, BalContent, BalField, BalFieldControl, BalFieldLabel, BalHeading, BalIcon, BalSelect, BalSelectOption, BalSnackbar, BalSpinner, BalStack } from "@baloise/ds-angular";
import { balBrandIconInsurancesPurple } from "@baloise/ds-brand-icons";
import { TranslocoDirective } from "@jsverse/transloco";
import { PrimasStateData } from "@mnv-autos/data";
import { DropdownOption } from "@mnv-autos/shared";

type OtrasOpcionesKey = 'numeroPlazasAseguradas' | 'capitalFallecimiento' | 'capitalInvalidez';

@Component({
    selector: 'lib-otras-opciones',
    standalone: true,
    imports: [
        BalCard,
        BalHeading,
        BalAccordion,
        BalAccordionSummary,
        BalStack,
        BalIcon,
        BalContent,
        BalAccordionTrigger,
        BalAccordionDetails,
        BalField,
        BalFieldLabel,
        BalFieldControl,
        BalSelect,
        BalSelectOption,
        BalButton,
        BalSpinner,
        BalSnackbar,
        TranslocoDirective,
    ],
    templateUrl: './otras-opciones.component.html',
    styleUrl: './otras-opciones.component.scss'
})
export class OtrasOpcionesComponent {
    readonly isLoading = input<boolean>(true);
    readonly areModalidadesLoaded = input<boolean>(false);

    // Listas con valores posibles
    readonly numeroPlazas = input.required<DropdownOption[]>();
    readonly capitalesFallecimiento = input.required<DropdownOption[]>();
    readonly capitalesInvalidez = input.required<DropdownOption[]>();

    readonly areListLoaded = computed(() =>
        this.numeroPlazas().length > 0 &&
        this.capitalesFallecimiento().length > 0 &&
        this.capitalesInvalidez().length > 0
    )

    // Valores guardados en store
    readonly _numeroPlazasAseguradas = input.required<string>();
    readonly _capitalFallecimiento = input.required<string>();
    readonly _capitalInvalidez = input.required<string>();

    // Valores locales
    readonly numeroPlazasAseguradas = signal<string>("");
    readonly capitalFallecimiento = signal<string>("");
    readonly capitalInvalidez = signal<string>("");

    readonly recalcular = output<PrimasStateData["datosGarantiaAutos"]>();
    readonly diferencias = output<boolean>();

    readonly areDiffs = computed(() =>
        this._numeroPlazasAseguradas() !== this.numeroPlazasAseguradas() ||
        this._capitalFallecimiento() !== this.capitalFallecimiento() ||
        this._capitalInvalidez() !== this.capitalInvalidez()
    )

    protected insuranceIcon = balBrandIconInsurancesPurple;

    constructor() {
        effect(() => {
            this.numeroPlazasAseguradas.set(this._numeroPlazasAseguradas());
        });
        effect(() => {
            this.capitalFallecimiento.set(this._capitalFallecimiento());
        });
        effect(() => {
            this.capitalInvalidez.set(this._capitalInvalidez());
        });

        effect(() => {
            this.diferencias.emit(this.areDiffs());
        })
    }

    cambiarOpciones(ev: CustomEvent, key: OtrasOpcionesKey) {
        switch (key) {
            case 'numeroPlazasAseguradas':
                this.numeroPlazasAseguradas.set(ev.detail);
                break;
            case 'capitalFallecimiento':
                this.capitalFallecimiento.set(ev.detail);
                break;
            case 'capitalInvalidez':
                this.capitalInvalidez.set(ev.detail);
                break;
        }
    }

    aplicarOtrasOpciones() {
        this.recalcular.emit({
            numeroPlazasAseguradas: this.numeroPlazasAseguradas(),
            capitalFallecimiento: this.capitalFallecimiento(),
            capitalInvalidez: this.capitalInvalidez()
        })
    }
}