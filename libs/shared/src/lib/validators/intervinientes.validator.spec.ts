import { validatePerson } from './intervinientes.validator';

describe('validación de país para CIF', () => {
	it('permite un tomador CIF sin país', () => {
		const result = validatePerson(
			{
				id: 'empresa',
				documento: 'cif',
				numeroDocumento: 'B12345674',
				pais: null,
				fechaNacimiento: null,
				tipoCarnet: null,
				fechaObtencionCarnet: null
			},
			'tomador'
		);
		expect(result.valid).toBe(true);
		expect(result.errors.pais).toBeUndefined();
	});
});
