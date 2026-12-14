import {
	createEmptyDireccion,
	createEmptyPerson,
	createEmptyTelefono,
	createInitialSeguroAnteriorState,
	createInitialVehiculoStateData,
	Person
} from '@mnv-autos/shared';
import { ApiVehiculoResponse } from '../dtos/busqueda-vehiculo.dto';
import { createEmptyBeneficiarioPersona } from '../models/datos-contratacion.model';
import {
	compararSeguro,
	compararVehiculo,
	validateBeneficiarios,
	validateIntervinienteContratacion,
	validateTomadorContratacion
} from './datos-contratacion.validator';

const apiVehiculo = (overrides: Partial<ApiVehiculoResponse> = {}): ApiVehiculoResponse =>
	({
		versionMasContratada: 1,
		codigoActividad: '',
		fechaPrimeraMatriculacion: '2020-05-10',
		versiones: [{ marca: { id: 'M1', nombre: 'Seat' }, modelo: { id: 'MO1', nombre: 'Ibiza' } }],
		...overrides
	}) as unknown as ApiVehiculoResponse;

const vehiculoState = () => ({
	...createInitialVehiculoStateData(),
	marcaSeleccionada: { id: 'M1', nombre: 'Seat', orden: 0, logoUrl: '' },
	modeloSeleccionado: { id: 'MO1', nombre: 'Ibiza' },
	fechaPrimeraMatriculacion: '2020-05-10'
});

describe('compararVehiculo', () => {
	it('no devuelve diferencias cuando marca, modelo y fecha coinciden', () => {
		expect(compararVehiculo(vehiculoState(), apiVehiculo())).toEqual([]);
	});

	it('lista todos los campos que difieren', () => {
		const api = apiVehiculo({
			fechaPrimeraMatriculacion: '2019-01-01',
			versiones: [{ marca: { id: 'M2' }, modelo: { id: 'MO2' } }] as never
		});
		expect(compararVehiculo(vehiculoState(), api)).toEqual(['marca', 'modelo', 'fechaPrimeraMatriculacion']);
	});

	it('acepta que la marca/modelo coincida con cualquiera de las versiones', () => {
		const api = apiVehiculo({
			versiones: [
				{ marca: { id: 'X' }, modelo: { id: 'Y' } },
				{ marca: { id: 'M1' }, modelo: { id: 'MO1' } }
			] as never
		});
		expect(compararVehiculo(vehiculoState(), api)).toEqual([]);
	});

	it('trata un vehículo sin marca o modelo como diferencia', () => {
		const vacio = { ...vehiculoState(), marcaSeleccionada: null, modeloSeleccionado: null };
		expect(compararVehiculo(vacio, apiVehiculo())).toEqual(['marca', 'modelo']);
	});
});

describe('compararSeguro', () => {
	const poliza = { aniosCompania: '3', numeroSiniestros: '0' };

	it('coincide cuando los valores declarados son iguales', () => {
		const seguro = { ...createInitialSeguroAnteriorState(), aniosAsegurado: '3', siniestros: '0' };
		expect(compararSeguro(seguro, poliza)).toEqual([]);
	});

	it('informa los campos que difieren', () => {
		const seguro = { ...createInitialSeguroAnteriorState(), aniosAsegurado: '5', siniestros: '2' };
		expect(compararSeguro(seguro, poliza)).toEqual(['numeroSiniestros', 'aniosCompania']);
	});

	it('no compara los valores no declarados', () => {
		expect(compararSeguro(createInitialSeguroAnteriorState(), poliza)).toEqual([]);
	});
});

describe('validadores de secciones', () => {
	const tomadorValido = (): Person => ({
		...createEmptyPerson(''),
		documento: 'dni',
		tratamiento: 'SR',
		correoElectronico: 'ana@example.com',
		telefono: { countryIso: 'ES', nationalNumber: '612345678', internationalNumber: '+34612345678' },
		idioma: 'ES'
	});

	it('valida el tomador completo', () => {
		expect(validateTomadorContratacion(tomadorValido())).toBe(true);
	});

	it.each([
		['tratamiento', { tratamiento: null }],
		['email', { correoElectronico: 'no-es-un-email' }],
		['teléfono', { telefono: createEmptyTelefono() }],
		['idioma', { idioma: '' }]
	])('rechaza el tomador sin %s válido', (_campo, patch) => {
		expect(validateTomadorContratacion({ ...tomadorValido(), ...patch })).toBe(false);
	});

	it('no exige tratamiento a una persona jurídica', () => {
		expect(validateTomadorContratacion({ ...tomadorValido(), tratamiento: null, documento: 'cif' })).toBe(true);
	});

	const intervinienteValido = (): Person => ({
		...createEmptyPerson(''),
		numeroDocumento: '12345678Z',
		tratamiento: 'SRA',
		nombre: 'Ana',
		primerApellido: 'Pérez',
		segundoApellido: '',
		telefono: { countryIso: 'ES', nationalNumber: '612345678', internationalNumber: '+34612345678' },
		mismaDireccionTomador: true,
		direccion: createEmptyDireccion()
	});

	it('el interviniente con la misma dirección del tomador no exige dirección propia', () => {
		expect(validateIntervinienteContratacion(intervinienteValido())).toBe(true);
	});

	it('el interviniente exige un teléfono informado y válido', () => {
		expect(validateIntervinienteContratacion({ ...intervinienteValido(), telefono: createEmptyTelefono() })).toBe(
			false
		);
		expect(validateIntervinienteContratacion({ ...intervinienteValido(), telefono: undefined })).toBe(false);
		expect(
			validateIntervinienteContratacion({
				...intervinienteValido(),
				telefono: { countryIso: 'ES', nationalNumber: '123', internationalNumber: '+34123' }
			})
		).toBe(false);
	});

	it('exige la dirección propia cuando no es la del tomador', () => {
		const sinDireccion = { ...intervinienteValido(), mismaDireccionTomador: false };
		expect(validateIntervinienteContratacion(sinDireccion)).toBe(false);

		const conDireccion = {
			...sinDireccion,
			direccion: {
				...createEmptyDireccion(),
				nombreVia: 'C/ León Benavente 3',
				codigoPostal: '29001',
				provincia: 'Málaga',
				localidad: 'Málaga'
			}
		};
		expect(validateIntervinienteContratacion(conDireccion)).toBe(true);
	});

	it('una persona sin datos de contratación informados exige tratamiento y nombre, pero no dirección propia', () => {
		const sinInformar = createEmptyPerson('');
		expect(validateIntervinienteContratacion(sinInformar)).toBe(false);
		expect(
			validateIntervinienteContratacion({
				...sinInformar,
				tratamiento: 'SR',
				nombre: 'Luis',
				primerApellido: 'Gil',
				telefono: { countryIso: 'ES', nationalNumber: '612345678', internationalNumber: '+34612345678' }
			})
		).toBe(true);
	});

	it('el interviniente exige tratamiento, nombre y primer apellido', () => {
		expect(validateIntervinienteContratacion({ ...intervinienteValido(), tratamiento: null })).toBe(false);
		expect(validateIntervinienteContratacion({ ...intervinienteValido(), nombre: '' })).toBe(false);
		expect(validateIntervinienteContratacion({ ...intervinienteValido(), primerApellido: ' ' })).toBe(false);
	});

	describe('beneficiarios', () => {
		const vacios = () => ({
			danios: createEmptyBeneficiarioPersona(),
			mismoBeneficiario: true,
			garantia: createEmptyBeneficiarioPersona()
		});

		it('son opcionales cuando están vacíos', () => {
			expect(validateBeneficiarios(vacios())).toBe(true);
		});

		it('si se informa algo, exigen nombre, primer apellido y DNI válido', () => {
			const parcial = { ...vacios(), danios: { ...createEmptyBeneficiarioPersona(), nombre: 'Ana' } };
			expect(validateBeneficiarios(parcial)).toBe(false);

			const completo = {
				...vacios(),
				danios: { ...createEmptyBeneficiarioPersona(), nombre: 'Ana', primerApellido: 'López', dni: '12345678Z' }
			};
			expect(validateBeneficiarios(completo)).toBe(true);
		});

		it('valida el beneficiario de la garantía solo cuando es distinto', () => {
			const garantiaParcial = { ...createEmptyBeneficiarioPersona(), nombre: 'Luis' };
			expect(validateBeneficiarios({ ...vacios(), garantia: garantiaParcial })).toBe(true);
			expect(validateBeneficiarios({ ...vacios(), mismoBeneficiario: false, garantia: garantiaParcial })).toBe(false);
		});
	});
});
