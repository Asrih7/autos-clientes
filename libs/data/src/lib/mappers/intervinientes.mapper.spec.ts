import { createEmptyPerson, createInitialIntervinientesState } from '@mnv-autos/shared';
import { combinarIntervinientes, separarIntervinientes } from './intervinientes.mapper';

const tomador = () => ({ ...createEmptyPerson(''), documento: 'dni' as const, numeroDocumento: '12345678Z' });

describe('combinarIntervinientes', () => {
	it('el propietario y el conductor habitual son el propio tomador cuando lo indican los checks', () => {
		const t = tomador();
		const vista = combinarIntervinientes(t, createInitialIntervinientesState());
		expect(vista.tomador).toBe(t);
		expect(vista.propietario).toBe(t);
		expect(vista.conductorHabitual).toBe(t);
	});

	it('si no lo son, conserva las personas guardadas', () => {
		const guardado = {
			...createInitialIntervinientesState(),
			tomadorEsPropietario: false,
			tomadorEsConductorHabitual: false,
			propietario: { ...createEmptyPerson(''), numeroDocumento: '47825136K' }
		};
		const vista = combinarIntervinientes(tomador(), guardado);
		expect(vista.propietario).toBe(guardado.propietario);
		expect(vista.conductorHabitual).toBe(guardado.conductorHabitual);
	});

	it('una persona jurídica nunca es conductor habitual', () => {
		const empresa = { ...tomador(), documento: 'cif' as const };
		const vista = combinarIntervinientes(empresa, createInitialIntervinientesState());
		expect(vista.tomadorEsConductorHabitual).toBe(false);
		expect(vista.conductorHabitual).not.toBe(empresa);
	});
});

describe('separarIntervinientes', () => {
	it('sin cambios en el carnet no hay nada que escribir en el cliente', () => {
		const guardado = createInitialIntervinientesState();
		const vista = combinarIntervinientes(tomador(), guardado);
		expect(separarIntervinientes(vista, vista, guardado).carnetTomador).toBeNull();
	});

	it('el carnet del tomador va al cliente y los demás datos se guardan sin copiar al tomador', () => {
		const guardado = createInitialIntervinientesState();
		const vista = combinarIntervinientes(tomador(), guardado);
		const editados = { ...vista, tomador: { ...vista.tomador, tipoCarnet: 'B', fechaObtencionCarnet: '2010-01-01' } };

		const resultado = separarIntervinientes(editados, vista, guardado);

		expect(resultado.carnetTomador).toEqual({ tipoCarnet: 'B', fechaObtencionCarnet: '2010-01-01' });
		expect(resultado.guardado.propietario).toBe(guardado.propietario);
		expect(resultado.guardado.conductorHabitual).toBe(guardado.conductorHabitual);
		expect(resultado.guardado).not.toHaveProperty('tomador');
	});

	it('guarda a la persona editada cuando el tomador no es esa persona', () => {
		const guardado = { ...createInitialIntervinientesState(), tomadorEsPropietario: false };
		const vista = combinarIntervinientes(tomador(), guardado);
		const propietario = { ...vista.propietario, numeroDocumento: '47825136K' };

		const { guardado: nuevo } = separarIntervinientes({ ...vista, propietario }, vista, guardado);
		expect(nuevo.propietario).toBe(propietario);
	});

	it('recuerda lo que eligió el usuario aunque la vista fuerce false para una persona jurídica', () => {
		const guardado = createInitialIntervinientesState();
		const vista = combinarIntervinientes({ ...tomador(), documento: 'cif' }, guardado);
		expect(vista.tomadorEsConductorHabitual).toBe(false);

		const { guardado: nuevo } = separarIntervinientes({ ...vista, tomadorEsPropietario: false }, vista, guardado);
		expect(nuevo.tomadorEsConductorHabitual).toBe(true);
	});
});
