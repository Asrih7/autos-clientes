import { getCountryCallingCode, isSupportedCountry, parsePhoneNumberFromString } from 'libphonenumber-js';
import type { CountryCode } from 'libphonenumber-js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isOptionalEmailValid(value: string): boolean {
	const normalized = value.trim();
	return normalized.length === 0 || EMAIL_PATTERN.test(normalized);
}

export function isOptionalPhoneValid(value: string, countryIso: CountryCode | null): boolean {
	const normalized = value.trim();
	if (!normalized) return true;
	if (!countryIso || !isSupportedCountry(countryIso)) return false;
	const phone = parsePhoneNumberFromString(normalized, countryIso);
	if (!phone || phone.countryCallingCode !== getCountryCallingCode(countryIso) || !phone.isValid()) return false;
	return phone.country ? phone.country === countryIso : phone.getPossibleCountries().includes(countryIso);
}
