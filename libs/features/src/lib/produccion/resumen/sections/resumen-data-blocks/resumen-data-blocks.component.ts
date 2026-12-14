import { Component, input, output } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { ResumenViewData } from '@mnv-autos/data';
import { CardAccordionComponent } from '@mnv-autos/ui';

@Component({
	selector: 'lib-resumen-data-blocks',
	imports: [CardAccordionComponent, TranslocoDirective],
	templateUrl: './resumen-data-blocks.component.html',
	styleUrl: './resumen-data-blocks.component.scss'
})
export class ResumenDataBlocksComponent {
	data = input.required<ResumenViewData>();
	insuranceIcon = input<string>('');
	clienteIcon = input<string>('');
	vehiculoIcon = input<string>('');
	beneficiariosIcon = input<string>('');

	edit = output<string>();
}
