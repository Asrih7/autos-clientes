import { ApiAccesorioResponse } from '../dtos/accesorio.dto';
import { mapToAccesoriosDomain } from './accesorio.mapper';

describe('mapToAccesoriosDomain', () => {
	it('conserva el código de tipo y mapea su descripción para el frontal', () => {
		const response: ApiAccesorioResponse = {
			idAccesorio: 1,
			idModeloVehiculo: 2,
			codigoAccesorio: 'ACC-1',
			anyoAccesorio: '2026',
			mesAccesorio: 1,
			importeAccesorio: 100,
			descripcionAccesorio: 'Accesorio de prueba',
			tipoAccesorio: 'O',
			descripcionTipoAccesorio: 'Opcionales'
		};

		expect(mapToAccesoriosDomain([response])[0]).toMatchObject({
			categoria: 'O',
			descripcionTipoAccesorio: 'Opcionales'
		});
	});
});
