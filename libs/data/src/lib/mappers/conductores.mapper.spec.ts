
import { completarTipoCarnetPorDefecto } from './conductores.mapper';
import { createEmptyPerson, createInitialIntervinientesState } from '@mnv-autos/shared';
import { combinarIntervinientes } from './intervinientes.mapper';

const intervinientesIniciales = () => combinarIntervinientes(createEmptyPerson(''), createInitialIntervinientesState());

describe('completarTipoCarnetPorDefecto', () => {
	it('rellena los carnets visibles y conserva los códigos elegidos', () => {
		const inicial = intervinientesIniciales();
		const intervinientes = {
			...inicial,
			tomadorEsConductorHabitual: false,
			conductorHabitual: { ...inicial.conductorHabitual, tipoCarnet: 'A' },
			conductoresOcasionales: [createEmptyPerson(''), { ...createEmptyPerson(''), tipoCarnet: 'A' }]
		};

		const actualizado = completarTipoCarnetPorDefecto(intervinientes, 'B');

		expect(actualizado.tomador.tipoCarnet).toBeNull();
		expect(actualizado.conductorHabitual.tipoCarnet).toBe('A');
		expect(actualizado.conductoresOcasionales.map((persona) => persona.tipoCarnet)).toEqual(['B', 'A']);
		expect(completarTipoCarnetPorDefecto(actualizado, 'B')).toBe(actualizado);
	});

	it('prioriza el carnet visible del tomador cuando los datos recuperados difieren', () => {
		const inicial = intervinientesIniciales();
		const actualizado = completarTipoCarnetPorDefecto(
			{
				...inicial,
				tomador: { ...inicial.tomador, tipoCarnet: 'A' },
				conductorHabitual: { ...inicial.conductorHabitual, tipoCarnet: 'B' }
			},
			'B'
		);

		expect(actualizado.tomador.tipoCarnet).toBe('A');
		expect(actualizado.conductorHabitual.tipoCarnet).toBe('A');
	});

	it('sincroniza el carnet del tomador conductor con el que ya estaba guardado', () => {
		const inicial = intervinientesIniciales();
		const actualizado = completarTipoCarnetPorDefecto(
			{
				...inicial,
				conductorHabitual: { ...inicial.conductorHabitual, tipoCarnet: 'A' }
			},
			'B'
		);

		expect(actualizado.tomador.tipoCarnet).toBe('A');
		expect(actualizado.conductorHabitual.tipoCarnet).toBe('A');
	});
});
