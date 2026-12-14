import { getCountries, getCountryCallingCode, parsePhoneNumberFromString } from 'libphonenumber-js';
import type { CountryCode } from 'libphonenumber-js';
import type { Telefono } from '@mnv-autos/shared';

/** Teléfono del campo de pantalla: igual que `Telefono`, con el país acotado a los que conoce libphonenumber. */
export interface PhoneNumberValue extends Telefono {
	countryIso: CountryCode | null;
}

const countryNames = new Intl.DisplayNames(['es'], { type: 'region' });
const countrySorter = new Intl.Collator('es');

export const COUNTRY_OPTIONS = getCountries()
	.map((iso) => ({
		iso,
		name: countryNames.of(iso) ?? iso,
		callingCode: `+${getCountryCallingCode(iso)}`
	}))
	.sort((a, b) => countrySorter.compare(a.name, b.name));

export function parsePhoneInput(value: string, selectedCountry: CountryCode | null): PhoneNumberValue {
	if (value.trim().startsWith('+')) {
		const parsed = parsePhoneNumberFromString(value);
		const possibleCountries = parsed?.getPossibleCountries() ?? [];
		const countryIso =
			parsed?.country ??
			(selectedCountry && possibleCountries.includes(selectedCountry) ? selectedCountry : possibleCountries[0]);
		if (parsed && countryIso) {
			return { countryIso, nationalNumber: parsed.nationalNumber, internationalNumber: parsed.number };
		}
	}
	return {
		countryIso: selectedCountry,
		nationalNumber: value,
		internationalNumber: formatInternationalPhoneNumber(value, selectedCountry)
	};
}

export function formatInternationalPhoneNumber(value: string, countryIso: CountryCode | null): string {
	const normalized = value.trim();
	if (!normalized || !countryIso) return normalized;
	return parsePhoneNumberFromString(normalized, countryIso)?.number ?? normalized;
}
