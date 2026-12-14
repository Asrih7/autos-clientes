import { Component, input, output } from '@angular/core';
import {
	BalCheckbox,
	BalField,
	BalFieldControl,
	BalFieldLabel,
	BalFieldMessage,
	BalHeading,
	BalInput,
	BalSelect,
	BalSelectOption
} from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { validateSearchDocument } from '@mnv-autos/shared';
import type { DropdownOption } from '@mnv-autos/shared';
import type { BeneficiarioPersonaState, BeneficiariosState } from '@mnv-autos/data';

type Bloque = 'danios' | 'garantia';
type CampoBeneficiario = 'nombre' | 'primerApellido' | 'segundoApellido' | 'dni' | 'nacionalidad';

@Component({
	selector: 'lib-beneficiarios-contratacion',
	imports: [
		TranslocoDirective,
		BalCheckbox,
		BalField,
		BalFieldControl,
		BalFieldLabel,
		BalFieldMessage,
		BalHeading,
		BalInput,
		BalSelect,
		BalSelectOption
	],
	templateUrl: './beneficiarios-contratacion.component.html'
})
export class BeneficiariosContratacionComponent {
	readonly beneficiarios = input.required<BeneficiariosState>();
	readonly nacionalidades = input<readonly DropdownOption[]>([]);

	readonly beneficiariosChange = output<Partial<BeneficiariosState>>();

	protected readonly bloques: readonly Bloque[] = ['danios', 'garantia'];

	protected dniInvalido(persona: BeneficiarioPersonaState): boolean {
		return persona.dni.trim().length > 0 && !validateSearchDocument(persona.dni);
	}

	protected onCampo(bloque: Bloque, campo: CampoBeneficiario, event: Event): void {
		const valor = String((event as CustomEvent).detail ?? '');
		const persona: BeneficiarioPersonaState = {
			...this.beneficiarios()[bloque],
			[campo]: campo === 'dni' ? valor.toUpperCase() : valor
		};
		this.beneficiariosChange.emit({ [bloque]: persona });
	}

	protected onMismoBeneficiario(event: Event): void {
		this.beneficiariosChange.emit({ mismoBeneficiario: !!(event as CustomEvent).detail });
	}
}
