import { isOptionalPhoneValid } from './comunicaciones.validator';

describe('isOptionalPhoneValid', () => {
	it('keeps an empty optional number valid', () => {
		expect(isOptionalPhoneValid('', null)).toBe(true);
		expect(isOptionalPhoneValid('600 123 456', null)).toBe(false);
	});

	it('validates national numbers against the selected country', () => {
		expect(isOptionalPhoneValid('600 123 456', 'ES')).toBe(true);
		expect(isOptionalPhoneValid('07123 456789', 'GB')).toBe(true);
		expect(isOptionalPhoneValid('07123 456789', 'ES')).toBe(false);
		expect(isOptionalPhoneValid('123 456 789', 'ES')).toBe(false);
	});

	it('rejects an international number from a different country', () => {
		expect(isOptionalPhoneValid('+34 612 345 678', 'ES')).toBe(true);
		expect(isOptionalPhoneValid('+34 612 345 678', 'GB')).toBe(false);
		expect(isOptionalPhoneValid('202 555 0123', 'US')).toBe(true);
		expect(isOptionalPhoneValid('202 555 0123', 'CA')).toBe(false);
	});
});
