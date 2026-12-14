import { ProyectoRecuperadoDto } from '../../../dtos/proyecto-recuperado.dto';
import { mapToClienteState } from './cliente-state.mapper';
import { mapToConductoresState } from './conductores-state.mapper';

const persona = (overrides: Record<string, unknown>) => ({
	tipoIdentificador: 'NIF',
	identificador: '',
	nombre: '',
	apellido1: '',
	apellido2: '',
	sexo: '',
	codigoTipoVia: '',
	codigoPostal: '28013',
	localidad: 'Madrid',
	codigoProvincia: '28',
	pais: 'ES',
	nombreCalle: 'Gran Vía',
	complemento: 'Gran Vía, 28013 Madrid',
	...overrides
});

const proyecto = (conductores: unknown[]) =>
	({
		tomador: persona({
			identificador: '12345678Z',
			nombre: 'Ana',
			apellido1: 'Pérez',
			email: 'ana@example.com',
			telefonoMovil: '34612345678',
			fechNaci: '01/01/1990'
		}),
		otrosDatos: { idioma: 'CA' },
		contrato: { efectoPoliza: '' },
		riesgoAutos: {
			propietario: persona({
				identificador: '47825136K',
				nombre: 'Luis',
				apellido1: 'Gómez',
				telefonoMovil: '34699888777',
				codigoPostal: '29001',
				codigoProvincia: '29',
				localidad: 'Málaga',
				nombreCalle: 'C/ León Benavente 3',
				complemento: '2ºB'
			}),
			conductores
		}
	}) as unknown as ProyectoRecuperadoDto;

const provincias = new Map([['29', 'Málaga']]);

describe('mapToClienteState: el tomador', () => {
	it('construye al tomador con su contacto, idioma y documento en el vocabulario de la persona', () => {
		const { tomador } = mapToClienteState(proyecto([]));
		expect(tomador).toMatchObject({
			documento: 'nif',
			numeroDocumento: '12345678Z',
			nombre: 'Ana',
			primerApellido: 'Pérez',
			correoElectronico: 'ana@example.com',
			idioma: 'CA',
			pais: 'ES'
		});
		expect(tomador.telefono).toMatchObject({ countryIso: 'ES', internationalNumber: '+34612345678' });
	});

	it('traduce el pasaporte del cliente al código de la persona', () => {
		const dto = proyecto([]);
		dto.tomador.tipoIdentificador = 'PASAPORTE';
		expect(mapToClienteState(dto).tomador.documento).toBe('passport');
	});

	it('toma el carnet del conductor habitual cuando es el propio tomador', () => {
		const dto = proyecto([
			persona({ identificador: '12345678Z', conductorHabitual: true, tipoCarne: 'B', fechaCarne: '01/06/2010' })
		]);
		expect(mapToClienteState(dto).tomador).toMatchObject({ tipoCarnet: 'B', fechaObtencionCarnet: '2010-06-01' });
	});

	it('no toma el carnet de un conductor habitual que es otra persona', () => {
		const dto = proyecto([
			persona({ identificador: '52714839M', conductorHabitual: true, tipoCarne: 'B', fechaCarne: '01/06/2010' })
		]);
		expect(mapToClienteState(dto).tomador.tipoCarnet).toBeNull();
	});
});

describe('mapToConductoresState: propietario y conductores', () => {
	it('no guarda al tomador (es el cliente)', () => {
		const { intervinientes } = mapToConductoresState(proyecto([]), provincias);
		expect(intervinientes).not.toHaveProperty('tomador');
	});

	it('recupera los datos de contratación del propietario y de los conductores distintos del tomador', () => {
		const dto = proyecto([
			persona({ identificador: '52714839M', nombre: 'Pedro', apellido1: 'Sanz', conductorHabitual: true }),
			persona({ identificador: '70123456Z', nombre: 'Marta', apellido1: 'Ruiz', conductorHabitual: false })
		]);
		const { intervinientes } = mapToConductoresState(dto, provincias);

		expect(intervinientes.propietario).toMatchObject({
			numeroDocumento: '47825136K',
			nombre: 'Luis',
			primerApellido: 'Gómez',
			mismaDireccionTomador: false,
			direccion: { nombreVia: 'C/ León Benavente 3', codigoPostal: '29001', provincia: 'Málaga', otros: '2ºB' }
		});
		expect(intervinientes.propietario.telefono?.internationalNumber).toBe('+34699888777');
		expect(intervinientes.conductorHabitual).toMatchObject({ nombre: 'Pedro', mismaDireccionTomador: true });
		expect(intervinientes.conductoresOcasionales[0]).toMatchObject({ numeroDocumento: '70123456Z', nombre: 'Marta' });
	});

	it('el conductor habitual es el tomador solo si es la misma persona', () => {
		const otraPersona = proyecto([persona({ identificador: '52714839M', conductorHabitual: true })]);
		expect(mapToConductoresState(otraPersona, provincias).intervinientes.tomadorEsConductorHabitual).toBe(false);

		const mismaPersona = proyecto([persona({ identificador: '12345678Z', conductorHabitual: true })]);
		expect(mapToConductoresState(mismaPersona, provincias).intervinientes.tomadorEsConductorHabitual).toBe(true);
	});

	it('el propietario es el tomador solo si es la misma persona', () => {
		const dto = proyecto([]);
		expect(mapToConductoresState(dto, provincias).intervinientes.tomadorEsPropietario).toBe(false);

		dto.riesgoAutos.propietario.identificador = '12345678Z';
		expect(mapToConductoresState(dto, provincias).intervinientes.tomadorEsPropietario).toBe(true);
	});
});
