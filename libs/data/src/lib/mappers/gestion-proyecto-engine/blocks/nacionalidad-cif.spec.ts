import { createInitialClienteStateData } from '../../../models/cliente-state.model';

import { mapRiesgoAutosBlock } from './riesgos-autos.mapper';
import { mapTomadorBlock } from './tomador.mapper';
import { createInitialPersistedAltaState, createInitialIntervinientesState, createInitialSeguroAnteriorState } from '@mnv-autos/shared';

describe('país de un cliente CIF en las peticiones', () => {
	it('omite el país del tomador y del propietario CIF', () => {
		const inicial = createInitialClienteStateData();
		const cliente = {
			...inicial,
			tomador: { ...inicial.tomador, documento: 'cif' as const, numeroDocumento: 'B12345674', pais: null }
		};
		const conductores = {
			intervinientes: createInitialIntervinientesState(),
			seguroAnterior: createInitialSeguroAnteriorState(),
			alta: createInitialPersistedAltaState()
		};

		// Una persona jurídica no tiene país: se envía vacío.
		expect(mapTomadorBlock(cliente).pais).toBe('');
		expect(mapRiesgoAutosBlock(null, cliente, conductores).propietario.pais).toBe('');
	});
});
