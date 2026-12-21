import { CurrencyPipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import { BalButton, BalCard, BalCardContent } from '@baloise/ds-angular';

@Component({
	selector: 'lib-vehicle-price-summary',
	imports: [BalButton, BalCard, BalCardContent, CurrencyPipe],
	templateUrl: './vehicle-price-summary.component.html',
	styleUrl: './vehicle-price-summary.component.scss'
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
