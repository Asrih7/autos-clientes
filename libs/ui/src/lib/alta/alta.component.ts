import { Component, input, output } from "@angular/core";
import { BalCard, BalCheckbox, BalDate, BalField, BalFieldControl, BalFieldLabel, BalHeading } from "@baloise/ds-angular";
import { TranslocoDirective } from "@jsverse/transloco";

import { dateToIso, isoToDate, AltaState } from "@mnv-autos/shared";


@Component({
    selector: 'lib-alta',
    standalone: true,
    imports: [
        BalHeading,
        BalCard,
        BalCheckbox,
        BalDate,
        BalField,
        BalFieldLabel,
        BalFieldControl,
        TranslocoDirective,
    ],
    templateUrl: './alta.component.html',
    styleUrl: './alta.component.scss'
})
export class AltaComponent {
    readonly state = input.required<AltaState>();
    readonly stateChange = output<AltaState>();

    readonly precotizado = input<boolean>(false);

    readonly todayIso = dateToIso(new Date());

    transformDateToIso(date: Date | null): string | undefined {
        return dateToIso(date)
    }

    onDateChange(ev: CustomEvent): void {
        const value = ev.detail;
        const fechaInicio = value ? isoToDate(String(value)) : null;

        this.stateChange.emit({
            ...this.state(),
            fechaInicio
        })
    }

    onCheckChange(ev: CustomEvent): void {
        const confirmacion = ev.detail === true || ev.detail === 'true';

        this.stateChange.emit({
            ...this.state(),
            confirmacion
        })
    }
}