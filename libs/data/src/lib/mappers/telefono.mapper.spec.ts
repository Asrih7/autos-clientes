import { mapTelefono, telefonoParaBackend } from './telefono.mapper';

describe('telefonoParaBackend', () => {
	it('envía los dígitos con el prefijo del país y sin el signo +', () => {
		expect(
			telefonoParaBackend({ countryIso: 'ES', nationalNumber: '658974562', internationalNumber: '+34658974562' })
		).toBe('34658974562');
	});

	it('sin teléfono envía una cadena vacía', () => {
		expect(telefonoParaBackend(undefined)).toBe('');
		expect(telefonoParaBackend({ countryIso: 'ES', nationalNumber: '', internationalNumber: '' })).toBe('');
	});
});

describe('mapTelefono', () => {
	it('interpreta el formato del backend, con prefijo y sin +', () => {
		expect(mapTelefono('34658974562')).toEqual({
			countryIso: 'ES',
			nationalNumber: '658974562',
			internationalNumber: '+34658974562'
		});
	});

	it('sigue aceptando el formato con +', () => {
		expect(mapTelefono('+34658974562').internationalNumber).toBe('+34658974562');
	});

	it('reconoce otros países por su prefijo', () => {
		expect(mapTelefono('33612345678')).toMatchObject({ countryIso: 'FR', nationalNumber: '612345678' });
	});

	it('un número sin prefijo se asume español', () => {
		expect(mapTelefono('658974562')).toMatchObject({ countryIso: 'ES', internationalNumber: '+34658974562' });
	});

	it('sin teléfono devuelve el teléfono vacío por defecto', () => {
		expect(mapTelefono(undefined)).toMatchObject({ countryIso: 'ES', nationalNumber: '', internationalNumber: '' });
		expect(mapTelefono('')).toMatchObject({ nationalNumber: '' });
	});
});
