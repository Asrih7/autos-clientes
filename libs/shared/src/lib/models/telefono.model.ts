export interface Telefono {
	countryIso: string | null;
	nationalNumber: string;
	internationalNumber: string;
}

export const createEmptyTelefono = (): Telefono => ({
	countryIso: 'ES',
	nationalNumber: '',
	internationalNumber: ''
});
