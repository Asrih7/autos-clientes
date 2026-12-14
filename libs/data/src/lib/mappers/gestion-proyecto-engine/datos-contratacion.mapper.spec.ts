import {
	createEmptyDireccion,
	createInitialIntervinientesState,
	createInitialSeguroAnteriorState,
	createInitialVehiculoStateData
} from '@mnv-autos/shared';
import { createInitialClienteStateData } from '../../models/cliente-state.model';
import { ConductoresStateData } from '../../store/conductores.store';
import { mapToContratarRequest, mapToGuardarProyectoRequest } from './gestion-proyecto.mapper';

const cliente = (conContacto = true) => {
	const inicial = createInitialClienteStateData();
	return {
		...inicial,
		tomador: {
			...inicial.tomador,
			documento: 'dni' as const,
			nombre: 'Ana',
			primerApellido: 'Hernández',
			numeroDocumento: '12345678Z',
			direccion: {
				...createEmptyDireccion(),
				nombreVia: 'Gran Vía',
				codigoPostal: '28013',
				localidad: 'Madrid',
				tipoVia: 'CL'
			},
			...(conContacto
				? {
						tratamiento: 'SRA',
						correoElectronico: 'ana@example.com',
						telefono: { countryIso: 'ES', nationalNumber: '612345678', internationalNumber: '+34612345678' },
						idioma: 'CA'
					}
				: {})
		}
	};
};

/** Propietario y conductor habitual distintos del tomador, con sus datos de contratación; un ocasional sin ellos. */
const conductores = (): ConductoresStateData => {
	const base = createInitialIntervinientesState();
	return {
		alta: { fechaInicio: '', confirmacion: true },
		seguroAnterior: createInitialSeguroAnteriorState(),
		intervinientes: {
			...base,
			tomadorEsPropietario: false,
			tomadorEsConductorHabitual: false,
			propietario: {
				...base.propietario,
				numeroDocumento: '47825136K',
				tratamiento: 'SR',
				nombre: 'Luis',
				primerApellido: 'Gómez',
				segundoApellido: 'Ruiz',
				telefono: { countryIso: 'ES', nationalNumber: '699888777', internationalNumber: '+34699888777' },
				mismaDireccionTomador: false,
				direccion: {
					...createEmptyDireccion(),
					nombreVia: 'C/ León Benavente 3',
					codigoPostal: '29001',
					localidad: 'Málaga',
					otros: '2ºB'
				}
			},
			conductorHabitual: {
				...base.conductorHabitual,
				numeroDocumento: '52714839M',
				tratamiento: 'SR',
				nombre: 'Pedro',
				primerApellido: 'Sanz',
				segundoApellido: '',
				telefono: { countryIso: 'ES', nationalNumber: '', internationalNumber: '' },
				mismaDireccionTomador: true,
				direccion: createEmptyDireccion()
			},
			conductoresOcasionales: [{ ...base.propietario, numeroDocumento: '70123456Z' }]
		}
	};
};

const baseInput = (conContacto = true) => ({
	cliente: cliente(conContacto),
	vehiculo: createInitialVehiculoStateData(),
	conductores: conductores(),
	coberturas: null,
	transversal: null,
	produccion: null
});

describe('engine: datos de contratación', () => {
	it('mapea email y teléfono del tomador desde el cliente', () => {
		const { tomador } = mapToGuardarProyectoRequest(baseInput());
		expect(tomador.email).toBe('ana@example.com');
		expect(tomador.telefonoMovil).toBe('34612345678');
	});

	it('sin contacto informado deja email y teléfono vacíos', () => {
		const { tomador } = mapToGuardarProyectoRequest(baseInput(false));
		expect(tomador.email).toBe('');
		expect(tomador.telefonoMovil).toBe('');
	});

	it('el propietario distinto del tomador usa su nombre, teléfono y dirección propios', () => {
		const { riesgoAutos } = mapToGuardarProyectoRequest(baseInput());
		expect(riesgoAutos.propietario).toMatchObject({
			identificador: '47825136K',
			nombre: 'Luis',
			apellido1: 'Gómez',
			apellido2: 'Ruiz',
			telefonoMovil: '34699888777',
			nombreCalle: 'C/ León Benavente 3',
			codigoPostal: '29001',
			codigoProvincia: '29',
			localidad: 'Málaga',
			complemento: '2ºB'
		});
	});

	it('con "misma dirección del tomador" el conductor hereda la dirección del tomador', () => {
		const { riesgoAutos } = mapToGuardarProyectoRequest(baseInput());
		const habitual = riesgoAutos.conductores.find((c) => c.conductorHabitual);
		expect(habitual).toMatchObject({
			nombre: 'Pedro',
			apellido1: 'Sanz',
			nombreCalle: 'Gran Vía',
			codigoPostal: '28013',
			codigoTipoVia: 'CL'
		});
	});

	it('un ocasional sin datos de contratación no tiene nombre y hereda la dirección del tomador', () => {
		const { riesgoAutos } = mapToGuardarProyectoRequest(baseInput());
		const ocasional = riesgoAutos.conductores.find((c) => !c.conductorHabitual);
		expect(ocasional).toMatchObject({
			identificador: '70123456Z',
			nombre: '',
			telefonoMovil: '',
			codigoPostal: '28013'
		});
	});

	it('el tomador que es propietario no toma datos de contratación de la persona', () => {
		const input = baseInput();
		input.conductores.intervinientes.tomadorEsPropietario = true;
		const { riesgoAutos } = mapToGuardarProyectoRequest(input);
		expect(riesgoAutos.propietario).toMatchObject({
			identificador: '12345678Z',
			nombre: 'Ana',
			email: 'ana@example.com'
		});
	});

	it('el idioma del cliente se usa si no hay uno explícito', () => {
		const request = mapToContratarRequest({
			...baseInput(),
			formValue: { metodoPago: 'DOMICILIACION', iban: 'ES0000000000000000000000' }
		});
		expect(request.otrosDatos.idioma).toBe('CA');
		expect(request.pago.codigoMedioPago).toBe('DOMICILIACION');
	});

	it('un idioma explícito tiene prioridad y sin ninguno se usa ES', () => {
		const explicito = mapToContratarRequest({
			...baseInput(),
			formValue: { metodoPago: 'TARJETA', iban: '', idioma: 'EN' }
		});
		expect(explicito.otrosDatos.idioma).toBe('EN');

		const ninguno = mapToContratarRequest({ ...baseInput(false), formValue: { metodoPago: 'TARJETA', iban: '' } });
		expect(ninguno.otrosDatos.idioma).toBe('ES');
	});
});
