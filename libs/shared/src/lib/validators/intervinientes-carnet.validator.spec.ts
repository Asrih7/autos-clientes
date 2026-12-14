import { DOCUMENT_TYPE_CODE } from '../utils/document-number-validator';
import type { Person } from '../models/intervinientes.model';
import { requiresCarnet, validatePerson } from './intervinientes.validator';

describe('carnet según la función del interviniente', () => {
	const casos = [
		{ nombre: 'ambos checks marcados', tomadorEsConductorHabitual: true, tomadorRequiereCarnet: true },
		{ nombre: 'solo tomador propietario', tomadorEsConductorHabitual: false, tomadorRequiereCarnet: false },
		{ nombre: 'solo tomador conductor habitual', tomadorEsConductorHabitual: true, tomadorRequiereCarnet: true },
		{ nombre: 'ambos checks desmarcados', tomadorEsConductorHabitual: false, tomadorRequiereCarnet: false }
	] as const;

	for (const caso of casos) {
		it(caso.nombre, () => {
			expect(requiresCarnet('tomador', caso.tomadorEsConductorHabitual)).toBe(caso.tomadorRequiereCarnet);
			expect(requiresCarnet('propietario', caso.tomadorEsConductorHabitual)).toBe(false);
			expect(requiresCarnet('conductor', caso.tomadorEsConductorHabitual)).toBe(true);
		});
	}

	it('solo exige carnet al tomador cuando también conduce', () => {
		const tomador: Person = {
			id: 'tomador',
			documento: DOCUMENT_TYPE_CODE.NIF,
			numeroDocumento: '12345678Z',
			pais: 'ES',
			fechaNacimiento: '1990-01-01',
			tipoCarnet: null,
			fechaObtencionCarnet: null
		};

		expect(validatePerson(tomador, 'tomador', false).valid).toBe(true);
		expect(validatePerson(tomador, 'tomador', true).errors).toMatchObject({
			tipoCarnet: 'required',
			fechaObtencionCarnet: 'required'
		});
	});
});
