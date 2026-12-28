import { CurrencyPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { DsButton, DsCard, DsCardContent } from '@helvetia-design/angular';

@Component({
	selector: 'lib-vehicle-price-summary',
	imports: [DsButton, DsCard, DsCardContent, CurrencyPipe],
	templateUrl: './vehicle-price-summary.component.html',
	styleUrl: './vehicle-price-summary.component.scss',
	host: { class: 'block' }
})
export class VehiclePriceSummaryComponent {
	vehicleTitle = input.required<string>();
	vehicleDetail = input('');
	registrationLabel = input('');
	registration = input('');
	modality = input('');
	amount = input<number | null>(null);
	modifyLabel = input<string | null>(null);
	modify = output<void>();
}
