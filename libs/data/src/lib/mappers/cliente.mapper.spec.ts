import { mapClienteDtoToDomain } from './cliente.mapper';
import { mapClienteData } from './gestion-proyecto-engine/blocks/tomador.mapper';
import { createInitialClienteStateData } from '../models/cliente-state.model';
import { createEmptyDireccion } from '@mnv-autos/shared';

describe('complemento de domicilio del cliente', () => {
	it('separa el resto de domicilio recibido de la dirección principal', () => {
		const cliente = mapClienteDtoToDomain({
			clientes: [
				{
					clienId: 1,
					documento: '12345678Z',
					tipoPersona: 'F',
					nombre: 'Ana',
					apell1: 'García',
					apell2: '',
					fecNac: '01/01/1990',
					domicilio: { tipoVia: 'Calle', via: 'Mayor', num: '1', restoDom: 'Portal 2, 3º B' }
				}
			],
			prospectoClientes: []
		});

		expect(cliente?.direccion.busquedaGoogle).toBe('Calle Mayor, Nº 1');
		expect(cliente?.direccion.otros).toBe('Portal 2, 3º B');
	});

	it('incluye el complemento opcional en el domicilio enviado', () => {
		const { tomador } = createInitialClienteStateData();
		const direccion = { ...createEmptyDireccion(), busquedaGoogle: 'Calle Mayor 1', otros: 'Portal 2, 3º B' };

		expect(mapClienteData({ ...tomador, direccion }).complemento).toBe('Calle Mayor 1, Portal 2, 3º B');
		expect(mapClienteData({ ...tomador, direccion: { ...direccion, otros: '' } }).complemento).toBe('Calle Mayor 1');
	});
});
