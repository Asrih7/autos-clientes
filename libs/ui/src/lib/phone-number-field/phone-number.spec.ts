import { COUNTRY_OPTIONS, formatInternationalPhoneNumber, parsePhoneInput } from './phone-number';

describe('international phone options', () => {
	it('provides a unique ISO code and calling code for every supported country', () => {
		expect(COUNTRY_OPTIONS.length).toBeGreaterThan(200);
		expect(new Set(COUNTRY_OPTIONS.map((country) => country.iso)).size).toBe(COUNTRY_OPTIONS.length);
		expect(COUNTRY_OPTIONS.find((country) => country.iso === 'ES')?.callingCode).toBe('+34');
	});

	it('splits a pasted international number into its country and national number', () => {
		expect(parsePhoneInput('+34 612 345 678', null)).toEqual({
			countryIso: 'ES',
			nationalNumber: '612345678',
			internationalNumber: '+34612345678'
		});
		expect(parsePhoneInput('+44 7700 900123', 'ES')).toEqual({
			countryIso: 'GB',
			nationalNumber: '7700900123',
			internationalNumber: '+447700900123'
		});
	});

	it('keeps the selected country for a national number', () => {
		expect(parsePhoneInput('07123 456789', 'GB')).toEqual({
			countryIso: 'GB',
			nationalNumber: '07123 456789',
			internationalNumber: '+447123456789'
		});
		expect(parsePhoneInput('600 123 456', null)).toEqual({
			countryIso: null,
			nationalNumber: '600 123 456',
			internationalNumber: '600 123 456'
		});
	});

	it('formats the outgoing value with the selected country calling code', () => {
		expect(formatInternationalPhoneNumber('657747574', 'ES')).toBe('+34657747574');
		expect(formatInternationalPhoneNumber('07123 456789', 'GB')).toBe('+447123456789');
		expect(formatInternationalPhoneNumber('', 'ES')).toBe('');
	});
});
