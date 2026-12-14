import { CommonModule } from '@angular/common';
import {
    Component,
    input,
    output,
} from '@angular/core';

import {
    BalIcon,
    BalSelect,
    BalSelectOption,
    BalDate,
    BalInput,
    BalButton,
    BalHeading,
    BalField,
    BalFieldLabel,
    BalFieldControl,
    BalCheckbox,
    BalCard,
    BalFieldMessage,
} from '@baloise/ds-angular';

import { validateSearchDocument, DocumentType, esEmpresa, dateToIso, DropdownOption, createEmptyPerson, PersonField, validatePerson, requiresCarnet, ValidationError, Intervinientes, Person, PersonRole, ValidationStatus, NACIONALIDAD_POR_DEFECTO } from '@mnv-autos/shared';

import { TranslocoDirective } from '@jsverse/transloco';

interface NumeroDocumentoValidationResult {
    readonly status: ValidationStatus;
    readonly documentType: DocumentType | null;
}

@Component({
    selector: 'lib-intervinientes',
    standalone: true,
    imports: [
        CommonModule,
        BalIcon,
        BalSelect,
        BalSelectOption,
        BalDate,
        BalInput,
        BalButton,
        BalHeading,
        BalField,
        BalFieldLabel,
        BalFieldControl,
        BalFieldMessage,
        BalCheckbox,
        BalCard,
        TranslocoDirective,
    ],
    templateUrl: './intervinientes.component.html',
    styleUrl: './intervinientes.component.scss'
})
export class IntervinientesComponent {
    readonly state = input.required<Intervinientes>();
    readonly stateChange = output<Intervinientes>();

    readonly paises = input.required<DropdownOption[]>();
    readonly paisesLoading = input(false);
    readonly paisesError = input(false);
    readonly retryPaises = output<void>();
    readonly tiposCarnet = input.required<DropdownOption[]>();
    readonly tipoCarnetPorDefecto = input<string | null>(null);
    readonly maxConductoresOcasionales = input.required<number>();

    readonly precotizado = input<boolean>(false);

    readonly todayIso = dateToIso(new Date());

    private readonly touchedFields = new Map<string, Set<keyof Person>>()
    protected readonly requiresCarnet = requiresCarnet;

    //#region Private methods
    private emitState(nextState: Intervinientes): void {
        this.stateChange.emit(nextState);
    }

    private fieldError(
        person: Person,
        role: PersonRole,
        field: PersonField,
    ): ValidationError | undefined {
        return validatePerson(person, role, this.state().tomadorEsConductorHabitual).errors[field];
    }

    private createEmptyConductor(): Person {
        return { ...createEmptyPerson(), tipoCarnet: this.tipoCarnetPorDefecto() };
    }

    private applyPersonRules(
        person: Person,
        role: PersonRole,
    ): Person {
        if (
            role === 'conductor' &&
            esEmpresa(person.documento)
        ) {
            return {
                ...person,
                documento: null,
                fechaNacimiento: null,
                tipoCarnet: null,
                fechaObtencionCarnet: null,
            };
        }

        if (esEmpresa(person.documento)) {
            return {
                ...person,
                pais: null,
                fechaNacimiento: null,
                tipoCarnet: null,
                fechaObtencionCarnet: null,
            };
        }

        return person;
    }

    private updatePerson(
        currentPerson: Person,
        changes: Partial<Person>,
        role: PersonRole,
        occasionalIndex?: number,
    ): void {
        const updatedPerson = this.applyPersonRules(
            {
                ...currentPerson,
                ...changes,
            },
            role,
        );

        this.replacePerson(
            updatedPerson,
            role,
            occasionalIndex,
        );
    }

    private replacePerson(
        updatedPerson: Person,
        role: PersonRole,
        occasionalIndex?: number,
    ): void {
        const currentState = this.state();

        if (occasionalIndex !== undefined) {
            const conductoresOcasionales =
                currentState.conductoresOcasionales.map(
                    (person, index) =>
                        index === occasionalIndex
                            ? updatedPerson
                            : person,
                );

            this.emitState({
                ...currentState,
                conductoresOcasionales,
            });

            return;
        }

        const nextState = this.updateMainPerson(
            currentState,
            role,
            updatedPerson,
        );

        this.emitState(nextState);
    }

    private updateMainPerson(
        currentState: Intervinientes,
        role: PersonRole,
        updatedPerson: Person,
    ): Intervinientes {
        switch (role) {
            case 'tomador':
                return {
                    ...currentState,
                    tomador: updatedPerson,
                };

            case 'propietario':
                return {
                    ...currentState,
                    propietario: updatedPerson,
                };

            case 'conductor':
                return {
                    ...currentState,
                    conductorHabitual: updatedPerson,
                };
        }
    }

    private markTouched(
        model: Person,
        field: keyof Person,
    ): void {
        const fields =
            this.touchedFields.get(model.id) ??
            new Set<keyof Person>();

        fields.add(field);
        this.touchedFields.set(model.id, fields);
    }

    private isTouched(
        model: Person,
        field: keyof Person,
    ): boolean {
        return this.touchedFields.get(model.id)?.has(field) ?? false;
    }

    private normalizeNumeroDocumento(
        numeroDocumento: string,
    ): string {
        return String(numeroDocumento ?? '')
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9ÑXYZ]/g, '');
    }

    private validateNumeroDocumento(
        numeroDocumento: string,
        role: PersonRole,
    ): NumeroDocumentoValidationResult {
        if (!numeroDocumento.trim()) {
            return {
                status: 'required',
                documentType: null,
            };
        }

        const validDocument =
            validateSearchDocument(numeroDocumento);

        if (!validDocument) {
            return {
                status: 'invalid',
                documentType: null,
            };
        }

        if (
            role === 'conductor' &&
            esEmpresa(validDocument.documentType)
        ) {
            return {
                status: 'invalid',
                documentType: null,
            };
        }

        return {
            status: 'valid',
            documentType: validDocument.documentType,
        };
    }
    ///#endregion Private methods

    //#region Checkboxes handlers
    onTomadorEsPropietarioChange(event: CustomEvent): void {
        const checked = event.detail === true || event.detail === 'true';

        const nextState: Intervinientes = {
            ...this.state(),
            tomadorEsPropietario: checked,
            // El tomador propietario no se copia: el estado lo toma del tomador.
            propietario: checked ? this.state().propietario : createEmptyPerson(),
        };

        this.emitState(nextState);
    }

    onTomadorEsConductorHabitualChange(event: CustomEvent): void {
        const checked = event.detail === true || event.detail === 'true';

        const tomadorActual = this.state().tomador;
        const codigoPorDefecto = this.tipoCarnetPorDefecto();
        const tomador = checked && !tomadorActual.tipoCarnet && codigoPorDefecto
            ? { ...tomadorActual, tipoCarnet: codigoPorDefecto }
            : tomadorActual;
        const nextState: Intervinientes = {
            ...this.state(),
            tomadorEsConductorHabitual: checked,
            tomador,
            conductorHabitual: checked ? this.state().conductorHabitual : this.createEmptyConductor(),
        };

        this.emitState(nextState);
    }
    //#endregion Checkboxes handlers

    //#region Conductor ocasional
    addConductorOcasional(): void {
        const currentState = this.state();
        const max = this.maxConductoresOcasionales();

        if (
            max > 0 &&
            currentState.conductoresOcasionales.length >= max
        ) {
            return;
        }

        this.emitState({
            ...currentState,
            conductoresOcasionales: [
                ...currentState.conductoresOcasionales,
                this.createEmptyConductor(),
            ],
        });
    }

    removeConductorOcasional(index: number): void {
        const currentState = this.state();

        if (
            index < 0 ||
            index >= currentState.conductoresOcasionales.length
        ) {
            return;
        }

        this.emitState({
            ...currentState,
            conductoresOcasionales:
                currentState.conductoresOcasionales.filter(
                    (_, currentIndex) => currentIndex !== index,
                ),
        });
    }

    canAddConductorOcasional(): boolean {
        const max = this.maxConductoresOcasionales();

        return (
            max <= 0 ||
            this.state().conductoresOcasionales.length < max
        );
    }
    //#endregion Conductor ocasional

    //#region Número documento
    onInputChange(
        event: CustomEvent,
        model: Person,
        role: PersonRole,
        occasionalIndex?: number,
    ): void {
        const numeroDocumento = String(event.detail ?? '');

        this.markTouched(model, 'numeroDocumento');

        this.updatePerson(
            model,
            {
                numeroDocumento,
                documento: null,
            },
            role,
            occasionalIndex,
        );
    }

    onNumeroDocumentoBlur(
        model: Person,
        role: PersonRole,
        occasionalIndex?: number,
    ): void {
        const numeroDocumento = this.normalizeNumeroDocumento(
            model.numeroDocumento,
        );

        const validation = this.validateNumeroDocumento(
            numeroDocumento,
            role,
        );

        /*
         * Documentos españoles (NIF/DNI): si no hay nacionalidad,
         * se asigna España por defecto. No sobrescribe una elegida.
         */
        const esDocumentoEspanol =
            validation.documentType === 'nif' || validation.documentType === 'dni';
        const paisPorDefecto =
            esDocumentoEspanol && !model.pais ? NACIONALIDAD_POR_DEFECTO : model.pais;

        const updatedPerson = this.applyPersonRules(
            {
                ...model,
                numeroDocumento,
                documento: validation.documentType,
                pais: paisPorDefecto,
            },
            role,
        );

        /*
         * Si el tomador era también conductor habitual y ahora
         * se ha identificado como CIF:
         *
         * 1. Actualizamos los datos del tomador.
         * 2. Desmarcamos tomadorEsConductorHabitual.
         * 3. Creamos un conductor habitual vacío.
         */
        if (
            role === 'tomador' &&
            esEmpresa(validation.documentType) &&
            this.state().tomadorEsConductorHabitual
        ) {
            const currentState = this.state();

            this.emitState({
                ...currentState,
                tomador: updatedPerson,
                tomadorEsConductorHabitual: false,
                conductorHabitual: this.createEmptyConductor(),
            });

            return;
        }

        this.replacePerson(
            updatedPerson,
            role,
            occasionalIndex,
        );
    }
    //#endregion Número de documento

    //#region Selects and dates handlers
    onSelectChange(
        event: CustomEvent,
        model: Person,
        field: 'pais' | 'tipoCarnet',
        role: PersonRole,
        occasionalIndex?: number,
    ): void {
        const value = event.detail;

        this.markTouched(model, field);

        this.updatePerson(
            model,
            {
                [field]: value == null ? null : String(value),
            },
            role,
            occasionalIndex,
        );
    }

    onDateChange(
        event: CustomEvent,
        model: Person,
        field: 'fechaNacimiento' | 'fechaObtencionCarnet',
        role: PersonRole,
        occasionalIndex?: number,
    ): void {
        const value = event.detail;

        const date = value ? String(value) : null;

        this.markTouched(model, field);

        this.updatePerson(
            model,
            {
                [field]: date,
            },
            role,
            occasionalIndex,
        );
    }

    //#endregion Selects and dates handlers

    //#region Validators
    isCIF(model: Person): boolean {
        return esEmpresa(model.documento);
    }

    getValidationMessage(
        error?: ValidationError,
    ): string | null {
        switch (error) {
            case 'required':
                return 'Campo obligatorio';

            case 'invalid':
                return 'Formato inválido';

            default:
                return null;
        }
    }

    personFieldError(
        model: Person,
        role: PersonRole,
        field: PersonField,
    ): string | null {
        if (!this.isTouched(model, field)) {
            return null;
        }

        return this.getValidationMessage(
            this.fieldError(model, role, field),
        );
    }
    //#endregion Validators

}
