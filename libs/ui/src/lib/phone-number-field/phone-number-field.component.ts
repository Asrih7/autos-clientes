import { Component, computed, input, output } from '@angular/core';
import {
	BalField,
	BalFieldControl,
	BalFieldLabel,
	BalFieldMessage,
	BalInput,
	BalInputGroup,
	BalSelect,
	BalSelectOption
} from '@baloise/ds-angular';
import { isSupportedCountry } from 'libphonenumber-js';
import type { CountryCode } from 'libphonenumber-js';
import { COUNTRY_OPTIONS, parsePhoneInput } from './phone-number';
import type { PhoneNumberValue } from './phone-number';

let nextErrorId = 0;

@Component({
	selector: 'lib-phone-number-field',
	imports: [
		BalField,
		BalFieldLabel,
		BalFieldControl,
		BalFieldMessage,
		BalInputGroup,
		BalSelect,
		BalSelectOption,
		BalInput
	],
	templateUrl: './phone-number-field.component.html',
	styleUrl: './phone-number-field.component.scss'
})
export class PhoneNumberFieldComponent {
	readonly countryIso = input<CountryCode | null>(null);
	readonly nationalNumber = input('');
	readonly label = input('Teléfono');
	readonly countryLabel = input('País o prefijo telefónico');
	readonly countryPlaceholder = input('Prefijo');
	readonly numberLabel = input('Número de teléfono');
	readonly placeholder = input('');
	readonly invalid = input(false);
	readonly invalidMessage = input('');
	readonly required = input(false);

	readonly valueChange = output<PhoneNumberValue>();
	readonly countryBlurred = output<void>();
	readonly blurred = output<void>();

	protected readonly countries = COUNTRY_OPTIONS;
	protected readonly errorId = `phone-number-error-${++nextErrorId}`;
	protected readonly displayedNationalNumber = computed(
		() => parsePhoneInput(this.nationalNumber(), this.countryIso()).nationalNumber
	);

	protected onCountryChange(event: CustomEvent<string | string[] | undefined>): void {
		const rawValue = Array.isArray(event.detail) ? event.detail[0] : event.detail;
		const countryIso = rawValue && isSupportedCountry(rawValue) ? rawValue : null;
		const currentValue = parsePhoneInput(this.nationalNumber(), this.countryIso()).nationalNumber;
		this.valueChange.emit(parsePhoneInput(currentValue, countryIso));
	}

	protected onNumberInput(event: CustomEvent<string | undefined>): void {
		this.valueChange.emit(parsePhoneInput(event.detail ?? '', this.countryIso()));
	}
}
