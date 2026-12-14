import { NgTemplateOutlet } from '@angular/common';
import { Component, input, output } from '@angular/core';
import {
	BalAccordion,
	BalAccordionSummary,
	BalAccordionDetails,
	BalAccordionTrigger,
	BalStack,
	BalContent,
	BalIcon,
	BalHeading,
	BalButton
} from '@baloise/ds-angular';

@Component({
	selector: 'lib-card-accordion',
	imports: [
		NgTemplateOutlet,
		BalAccordion,
		BalAccordionSummary,
		BalAccordionDetails,
		BalAccordionTrigger,
		BalStack,
		BalContent,
		BalIcon,
		BalHeading,
		BalButton
	],
	templateUrl: './card-accordion.component.html',
	styleUrl: './card-accordion.component.scss'
})
export class CardAccordionComponent {
	title = input.required<string>();
	icon = input<string>('');
	isActive = input<boolean>(false);
	collapsible = input<boolean>(true);
	showEditButton = input<boolean>(false);
	editLabel = input<string>('Editar');
	/** Segunda acción junto a la de editar (p. ej. "Editar datos contacto"); vacío = no se muestra. */
	secondaryEditLabel = input<string>('');

	editClicked = output<void>();
	secondaryEditClicked = output<void>();
}
