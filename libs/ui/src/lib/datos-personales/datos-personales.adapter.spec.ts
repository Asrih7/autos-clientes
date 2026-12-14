import { createEmptyPerson } from '@mnv-autos/shared';
import { fromDatosPersonalesUi, toDatosPersonalesUi } from './datos-personales.adapter';

describe('datos-personales adapter', () => {
	it('traduce la persona al vocabulario de la pantalla del cliente', () => {
		const persona = {
			...createEmptyPerson(''),
			documento: 'passport' as const,
			numeroDocumento: 'AB123456',
			pais: 'FR',
			nombre: 'Ana',
			razonSocial: null
		};
		expect(toDatosPersonalesUi(persona)).toMatchObject({
			tipoDocumento: 'PASAPORTE',
			numeroDocumento: 'AB123456',
			nacionalidad: 'FR',
			nombre: 'Ana'
		});
	});

	it('sin documento no hay tipo de documento', () => {
		expect(toDatosPersonalesUi(createEmptyPerson('')).tipoDocumento).toBeNull();
	});

	it('traduce de vuelta solo los campos que cambian', () => {
		expect(fromDatosPersonalesUi({ nombre: 'Luis' })).toEqual({ nombre: 'Luis' });
		expect(fromDatosPersonalesUi({ nacionalidad: 'ES', numeroDocumento: null })).toEqual({
			pais: 'ES',
			numeroDocumento: ''
		});
	});

	it('el tipo de documento del cliente se convierte al código de la persona, y uno inválido a null', () => {
		expect(fromDatosPersonalesUi({ tipoDocumento: 'PASAPORTE' })).toEqual({ documento: 'passport' });
		expect(fromDatosPersonalesUi({ tipoDocumento: 'NIF' })).toEqual({ documento: 'nif' });
		expect(fromDatosPersonalesUi({ tipoDocumento: 'XYZ' })).toEqual({ documento: null });
	});
});
