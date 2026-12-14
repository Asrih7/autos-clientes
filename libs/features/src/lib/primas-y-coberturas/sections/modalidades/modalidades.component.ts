import { CurrencyPipe, registerLocaleData } from "@angular/common";
import localeEs from '@angular/common/locales/es';
import { Component, computed, effect, input, output, signal } from "@angular/core";
import { BalButton, BalCard, BalCardContent, BalCardTitle, BalCarousel, BalCarouselItem, BalDivider, BalHeading, BalList, BalListItem, BalListItemContent, BalListItemTitle, BalSelect, BalSelectOption, BalSnackbar, BalSpinner, BalStack, BalTabItem, BalTabs } from "@baloise/ds-angular";
import { TranslocoDirective } from "@jsverse/transloco";
import { Escenario, GrupoEscenarios, COMPARATIVA_TAB_VALUE } from "@mnv-autos/data";

registerLocaleData(localeEs);

@Component({
    selector: 'lib-modalidades',
    standalone: true,
    imports: [
        BalCard,
        BalHeading,
        BalTabs,
        BalTabItem,
        BalCarousel,
        BalCarouselItem,
        BalCardTitle,
        BalCardContent,
        BalSpinner,
        BalSnackbar,
        BalDivider,
        BalButton,
        BalList,
        BalListItem,
        BalListItemContent,
        BalListItemTitle,
        BalStack,
        BalSelect,
        BalSelectOption,
        CurrencyPipe,
        TranslocoDirective,
    ],
    templateUrl: './modalidades.component.html',
    styleUrl: './modalidades.component.scss'
})
export class ModalidadesComponent {
    readonly loadingCotizar = input<boolean>(true);

    readonly modalidadesAgrupadas = input.required<GrupoEscenarios[]>();
    readonly seleccionGrupo = input.required<string | null>();
    readonly escenarioSeleccionado = input.required<string>();
    readonly precotizado = input<boolean>(false);

    readonly cambioGrupo = output<string>();
    readonly seleccionarEscenario = output<Escenario>();
    readonly irModalidad = output<Escenario>();

    readonly COMPARATIVA_TAB_VALUE = COMPARATIVA_TAB_VALUE;
    readonly listaEscenarios = computed(() =>
        this.modalidadesAgrupadas().flatMap(g => g.escenarios)
    );

    readonly TODO_RIESGO_CODE = "TR" as const;
    readonly grupoTodoRiesgo = computed(() =>
        this.modalidadesAgrupadas().find(g => g.codigo === this.TODO_RIESGO_CODE)
    );

    readonly todoRiesgoSinFranquicia = computed(() =>
        this.grupoTodoRiesgo()?.escenarios.find(e => e.franquicia === 0)
    )
    readonly todoRiesgoConFranquicias = computed(() =>
        (this.grupoTodoRiesgo()?.escenarios ?? []).filter(escenario => escenario.franquicia > 0)
    )

    readonly franquiciaSeleccionada = computed(() => {
        const franquicias = this.todoRiesgoConFranquicias() ?? [];

        const escenarioActual = franquicias.find(
            escenario => escenario.codigo === this.escenarioSeleccionado()
        );

        if (escenarioActual) return escenarioActual;

        const ultimaSeleccionada = franquicias.find(
            escenario => escenario.codigo === this.ultimaFranquiciaSeleccionada()
        );

        return ultimaSeleccionada ?? franquicias[0];
    });

    private readonly ultimaFranquiciaSeleccionada = signal<string | null>(null);

    constructor() {
        effect(() => {
            const escenarioSeleccionado = this.escenarioSeleccionado();

            const franquiciaEncontrada =
                this.todoRiesgoConFranquicias()?.find(
                    escenario => escenario.codigo === escenarioSeleccionado
                );

            if (franquiciaEncontrada) {
                this.ultimaFranquiciaSeleccionada.set(
                    franquiciaEncontrada.codigo
                );
            }
        });
    }

    cambiarFranquicia(ev: CustomEvent): void {
        const codigoEscenario = ev.detail;

        const escenario = this.todoRiesgoConFranquicias()?.find(
            escenario => escenario.codigo === codigoEscenario
        );

        if (!escenario) return;

        this.ultimaFranquiciaSeleccionada.set(escenario.codigo);
        this.seleccionarEscenario.emit(escenario);
    }

    cambiarGrupo(ev: CustomEvent): void {
        // workaround para evitar cambios detonados por bal-carousel
        if (this.modalidadesAgrupadas().some(grupo => grupo.codigo === ev.detail)
            || ev.detail === COMPARATIVA_TAB_VALUE) {
            this.cambioGrupo.emit(ev.detail);
        }
    }

    clickEscenario(escenario: Escenario): void {
        // evita actualizaciones innecesarias y llamados duplicados
        if (escenario.codigo === this.escenarioSeleccionado()) {
            return;
        }

        this.seleccionarEscenario.emit(escenario);
    }

    verModalidad(escenario: Escenario): void {
        this.irModalidad.emit(escenario);
    }

    mostrarOpcionales(escenario: Escenario): boolean {
        return escenario.coberturasOpcionales.some(op => op.contratada);
    }
}