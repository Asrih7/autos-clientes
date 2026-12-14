import { createInitialIntervinientesState } from '@mnv-autos/shared';
import { createInitialClienteStateData } from '../models/cliente-state.model';
import { createInitialDatosContratacionState } from '../models/datos-contratacion.model';
import { mapToResumenViewData } from './resumen-view.mapper';

describe('mapToResumenViewData: beneficiarios', () => {
	const paises = [{ value: 'AF', label: 'AFGANISTAN' }];
	const persona = {
		nombre: 'Ana',
		primerApellido: 'Torres',
		segundoApellido: 'Gil',
		dni: '12345678Z',
		nacionalidad: 'AF'
	};
	const datos = (cambios: Partial<ReturnType<typeof createInitialDatosContratacionState>['beneficiarios']>) => {
		const base = createInitialDatosContratacionState();
		return { ...base, beneficiarios: { ...base.beneficiarios, ...cambios } };
	};
	const mapear = (d: ReturnType<typeof datos> | null) =>
		mapToResumenViewData(createInitialClienteStateData(), null, null, null, paises, d);

	it('mapea nombre completo, documento y nacionalidad del catálogo', () => {
		const { beneficiarios } = mapear(datos({ danios: persona, mismoBeneficiario: true }));
		expect(beneficiarios?.danios).toEqual({
			nombre: 'Ana Torres Gil',
			documento: '12345678Z',
			nacionalidad: 'AFGANISTAN'
		});
	});

	it('si es el mismo beneficiario, la garantía replica los daños', () => {
		const { beneficiarios } = mapear(datos({ danios: persona, mismoBeneficiario: true }));
		expect(beneficiarios?.mismoBeneficiario).toBe(true);
		expect(beneficiarios?.garantia).toEqual(beneficiarios?.danios);
	});

	it('si son distintos, mapea el beneficiario de la garantía por separado', () => {
		const garantia = { ...persona, nombre: 'Luis', dni: '87654321X' };
		const { beneficiarios } = mapear(datos({ danios: persona, garantia, mismoBeneficiario: false }));
		expect(beneficiarios?.garantia.nombre).toBe('Luis Torres Gil');
		expect(beneficiarios?.garantia.documento).toBe('87654321X');
	});

	it('un beneficiario vacío se muestra con guiones', () => {
		const vacio = { nombre: '', primerApellido: '', segundoApellido: '', dni: '', nacionalidad: null };
		const { beneficiarios } = mapear(datos({ danios: vacio }));
		expect(beneficiarios?.danios).toEqual({ nombre: '---', documento: '---', nacionalidad: '---' });
	});

	it('sin datos de contratación no hay beneficiarios', () => {
		expect(mapear(null).beneficiarios).toBeUndefined();
	});
});

describe('mapToResumenViewData: nacionalidad', () => {
	const inicial = createInitialClienteStateData();
	const cliente = { ...inicial, tomador: { ...inicial.tomador, pais: 'AF' } };

	it('muestra la descripción del país obtenida del catálogo', () => {
		const resumen = mapToResumenViewData(cliente, null, null, null, [{ value: 'AF', label: 'AFGANISTAN' }]);
		expect(resumen.cliente.nacionalidad).toBe('AFGANISTAN');
	});

	it('conserva el código si todavía no se ha cargado el catálogo', () => {
		const resumen = mapToResumenViewData(cliente, null, null, null);
		expect(resumen.cliente.nacionalidad).toBe('AF');
	});
});

describe('mapToResumenViewData: intervinientes distintos del tomador', () => {
	const conductores = (tomadorEsPropietario: boolean, tomadorEsConductorHabitual: boolean) =>
		({
			...{ alta: undefined },
			intervinientes: {
				...createInitialIntervinientesState(),
				tomadorEsPropietario,
				tomadorEsConductorHabitual
			}
		}) as unknown as Parameters<typeof mapToResumenViewData>[2];
	const mapear = (c: Parameters<typeof mapToResumenViewData>[2]) =>
		mapToResumenViewData(createInitialClienteStateData(), null, c, null);

	it('no informa propietario ni conductor habitual si son el tomador', () => {
		const { intervinientes } = mapear(conductores(true, true));
		expect(intervinientes.propietario).toBeUndefined();
		expect(intervinientes.conductorHabitual).toBeUndefined();
	});

	it('informa solo el propietario si es otra persona', () => {
		const { intervinientes } = mapear(conductores(false, true));
		expect(intervinientes.propietario).toBeDefined();
		expect(intervinientes.conductorHabitual).toBeUndefined();
	});

	it('informa solo el conductor habitual si es otra persona', () => {
		const { intervinientes } = mapear(conductores(true, false));
		expect(intervinientes.propietario).toBeUndefined();
		expect(intervinientes.conductorHabitual).toBeDefined();
	});

	it('muestra el nombre completo de la otra persona, que se informa en Datos de contratación', () => {
		const stored = {
			alta: undefined,
			intervinientes: {
				...createInitialIntervinientesState(),
				tomadorEsPropietario: false,
				propietario: {
					...createInitialIntervinientesState().propietario,
					numeroDocumento: '47825136K',
					nombre: 'Luis',
					primerApellido: 'Gómez',
					segundoApellido: 'Ruiz'
				}
			}
		} as unknown as Parameters<typeof mapToResumenViewData>[2];

		expect(mapear(stored).intervinientes.propietario?.nombre).toBe('Luis Gómez Ruiz');
	});

	it('el tomador siempre aparece, con su documento, carnet, tratamiento y datos de contacto', () => {
		const inicial = createInitialClienteStateData();
		const cliente = {
			...inicial,
			tomador: {
				...inicial.tomador,
				numeroDocumento: '12345678Z',
				tratamiento: 'SR',
				nombre: 'Ana',
				primerApellido: 'Pérez',
				correoElectronico: 'ana@example.com',
				idioma: 'CA',
				telefono: { countryIso: 'ES', nationalNumber: '612345678', internationalNumber: '+34612345678' },
				tipoCarnet: 'B',
				fechaObtencionCarnet: '2010-01-01'
			}
		};

		const { intervinientes } = mapToResumenViewData(cliente, null, null, null);

		expect(intervinientes.tomador).toEqual({
			nombre: 'Ana Pérez',
			documento: '12345678Z',
			fechaNacimiento: '---',
			tipoCarnet: 'B',
			edadObtencion: '01/01/2010',
			tratamiento: 'Señor',
			telefono: '+34612345678',
			email: 'ana@example.com',
			idioma: 'Català'
		});
	});

	it.each([
		[true, true],
		[true, false],
		[false, true],
		[false, false]
	])('indica si el tomador es también propietario (%s) y conductor habitual (%s)', (propietario, habitual) => {
		const { intervinientes } = mapear(conductores(propietario, habitual));
		expect(intervinientes.tomadorEsPropietario).toBe(propietario);
		expect(intervinientes.tomadorEsConductorHabitual).toBe(habitual);
	});

	it('propietario y conductor distintos del tomador muestran tratamiento y teléfono, pero no el correo ni el idioma', () => {
		const stored = {
			alta: undefined,
			intervinientes: {
				...createInitialIntervinientesState(),
				tomadorEsPropietario: false,
				propietario: {
					...createInitialIntervinientesState().propietario,
					numeroDocumento: '47825136K',
					tratamiento: 'SRA',
					telefono: { countryIso: 'ES', nationalNumber: '699888777', internationalNumber: '+34699888777' }
				}
			}
		} as unknown as Parameters<typeof mapToResumenViewData>[2];

		const { propietario } = mapear(stored).intervinientes;

		expect(propietario).toMatchObject({ tratamiento: 'Señora', telefono: '+34699888777' });
		expect(propietario?.email).toBeUndefined();
		expect(propietario?.idioma).toBeUndefined();
	});

	it('sin datos de conductores no informa ninguno', () => {
		const { intervinientes } = mapear(null);
		expect(intervinientes.propietario).toBeUndefined();
		expect(intervinientes.conductorHabitual).toBeUndefined();
	});
});
