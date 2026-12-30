import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { DATOS_PERSONA_VACIOS, DatosPersona, DatosPersonaField } from '@mnv-autos-clientes/shared';
import { DatosPersonaComponent } from './datos-persona.component';
import { GooglePlacesAutocompleteService } from '../google-places/google-places-autocomplete.service';

describe('DatosPersonaComponent', () => {
	let googlePlaces: {
		conectarAutocomplete: ReturnType<typeof vi.fn>;
		resolverDireccion: ReturnType<typeof vi.fn>;
	};

	beforeEach(async () => {
		googlePlaces = {
			conectarAutocomplete: vi.fn().mockResolvedValue(null),
			resolverDireccion: vi.fn().mockResolvedValue(null)
		};

		await customElements.whenDefined('ds-input');
		stubDsInputNativeElement();

		await TestBed.configureTestingModule({
			imports: [
				DatosPersonaComponent,
				TranslocoTestingModule.forRoot({
					langs: { es: { tarificacion: { datosPersona: getTranslations() } } },
					translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
					preloadLangs: true
				})
			],
			providers: [{ provide: GooglePlacesAutocompleteService, useValue: googlePlaces }]
		}).compileComponents();
	});

	it('renders only the configured fields in their generic order', () => {
		const { fixture } = createComponent(['nif', 'direccion', 'numero', 'email']);
		const ids = [...fixture.nativeElement.querySelectorAll('ds-input')].map((input: Element) => input.id);

		expect(ids).toEqual(['nif', 'direccion', 'numero', 'email']);
		expect(fixture.nativeElement.querySelector('ds-checkbox')).toBeNull();
	});

	it('keeps hidden values and defaults the searchable country selector to Spain', () => {
		const datos = { ...DATOS_PERSONA_VACIOS, nombre: 'Ana' };
		const { component, fixture } = createComponent(['telefonoMovil'], datos);
		const select = fixture.nativeElement.querySelector('ds-select');

		expect(select.value).toBe('ESP');
		expect(fixture.nativeElement.textContent).toContain('+34 (ESP)');

		fixture.componentRef.setInput('camposVisibles', []);
		fixture.detectChanges();
		expect(component.datos().nombre).toBe('Ana');
	});

		it('allows only digits in the mobile phone field', () => {
		const { component, fixture } = createComponent(['telefonoMovil']);
		const telefonoInput = fixture.nativeElement.querySelector('#telefonoMovil') as HTMLElement;

		telefonoInput.dispatchEvent(new CustomEvent('dsInput', { detail: '612abc-34' }));
		fixture.detectChanges();

		expect(telefonoInput.getAttribute('allowedKeyPress')).toBe('[0-9]');
		expect(component.datos().telefonoMovil).toBe('61234');
	});

	it('disables configured fields, ignores their changes and does not connect Google for a locked address', async () => {
		const datos = { ...DATOS_PERSONA_VACIOS, nif: '12345678Z', direccion: 'Calle Mayor' };
		const { component, fixture } = createComponent(['nif', 'direccion'], datos, false, ['nif', 'direccion']);
		const access = component as unknown as {
			actualizarTexto: (field: 'nif', event: Event) => void;
			actualizarDireccion: (event: Event) => void;
			aplicarDireccionGoogle: (direccion: { direccion: string; numero: string }) => void;
		};

		access.actualizarTexto('nif', new CustomEvent('dsInput', { detail: 'X1234567L' }));
		access.actualizarDireccion(new CustomEvent('dsInput', { detail: 'Calle Alcalá' }));
		access.aplicarDireccionGoogle({ direccion: 'Calle Google', numero: '10' });
		await fixture.whenStable();

		expect(fixture.nativeElement.querySelector('#nif').disabled).toBe(true);
		expect(fixture.nativeElement.querySelector('#direccion').disabled).toBe(true);
		expect(component.datos()).toMatchObject({ nif: '12345678Z', direccion: 'Calle Mayor', numero: '' });
		expect(googlePlaces.conectarAutocomplete).not.toHaveBeenCalled();
	});

	it('renders sex as a two-option button group', () => {
		const { fixture } = createComponent(['sexo']);
		const group = fixture.nativeElement.querySelector('ds-radio-group');
		const radios = [...fixture.nativeElement.querySelectorAll('ds-radio')];

		expect(group.hasAttribute('tile')).toBe(true);
		expect(group.getAttribute('cols')).toBe('2');
		expect(radios).toHaveLength(2);
		expect(radios.map((radio: Element) => radio.textContent?.trim())).toEqual(['Hombre', 'Mujer']);
	});

	it('shows accessible errors on submit and emits data and validity changes', () => {
		const { component, fixture } = createComponent(['email'], DATOS_PERSONA_VACIOS, true);
		const validity = vi.fn();
		component.validezChange.subscribe(validity);
		const access = component as unknown as { actualizarTexto: (field: 'email', event: Event) => void };

		fixture.detectChanges();
		expect(fixture.nativeElement.querySelector('#email').invalidText).toBe('Correo inválido');

		access.actualizarTexto('email', new CustomEvent('dsInput', { detail: 'persona@example.com' }));
		fixture.detectChanges();

		expect(component.datos().email).toBe('persona@example.com');
		expect(validity).toHaveBeenLastCalledWith(true);
		expect((fixture.nativeElement.querySelector('#email') as HTMLElement & { invalid?: boolean }).invalid).toBeFalsy();
	});

	it('connects Google Autocomplete to the native Helvetia input', async () => {
		const { fixture } = createComponent(['direccion', 'numero']);

		await fixture.whenStable();

		expect(googlePlaces.conectarAutocomplete).toHaveBeenCalledWith(expect.any(HTMLInputElement), expect.any(Function));
	});

	it('fills address and number from Google while preserving supplementary address fields', () => {
		const datos = { ...DATOS_PERSONA_VACIOS, piso: '3', bloque: 'B', letra: 'A' };
		const { component, fixture } = createComponent(['direccion', 'numero', 'piso', 'bloque', 'letra'], datos);
		const access = component as unknown as {
			aplicarDireccionGoogle: (direccion: { direccion: string; numero: string }) => void;
		};

		access.aplicarDireccionGoogle({ direccion: 'Calle Mayor', numero: '6' });
		fixture.detectChanges();

		expect(component.datos()).toMatchObject({
			direccion: 'Calle Mayor',
			numero: '6',
			piso: '3',
			bloque: 'B',
			letra: 'A'
		});
	});

	it('keeps manual address entry when Google is unavailable', () => {
		const { component } = createComponent(['direccion']);
		const access = component as unknown as { actualizarDireccion: (event: Event) => void };

		access.actualizarDireccion(new CustomEvent('dsInput', { detail: 'Calle sin resultados' }));

		expect(component.datos().direccion).toBe('Calle sin resultados');
	});

	it('asks for a postcode only after Google cannot resolve it with the street number', async () => {
		const { component, fixture } = createComponent(['direccion', 'numero']);
		fixture.componentRef.setInput('solicitarCodigoPostalManual', true);
		const access = component as unknown as {
			aplicarDireccionGoogle: (direccion: { direccion: string; numero: string; codigoPostal: string }) => void;
			actualizarNumero: (event: Event) => void;
			completarDireccionConNumero: () => Promise<void>;
		};

		access.aplicarDireccionGoogle({ direccion: 'Calle Mayor', numero: '', codigoPostal: '' });
		fixture.detectChanges();
		expect(fixture.nativeElement.querySelector('#codigoPostal')).toBeNull();

		googlePlaces.resolverDireccion.mockResolvedValueOnce(null);
		access.actualizarNumero(new CustomEvent('dsInput', { detail: '6' }));
		await access.completarDireccionConNumero();
		fixture.detectChanges();

		expect(fixture.nativeElement.querySelector('#codigoPostal')).not.toBeNull();
	});

	it('resolves the full address after entering its number', async () => {
		const { component } = createComponent(['direccion', 'numero']);
		const access = component as unknown as {
			aplicarDireccionGoogle: (direccion: { direccion: string; numero: string; codigoPostal: string }) => void;
			actualizarNumero: (event: Event) => void;
			completarDireccionConNumero: () => Promise<void>;
		};
		googlePlaces.resolverDireccion.mockResolvedValueOnce({
			direccion: 'Calle Mayor',
			numero: '1',
			codigoPostal: '28013'
		});

		access.aplicarDireccionGoogle({ direccion: 'Calle Mayor', numero: '', codigoPostal: '' });
		access.actualizarNumero(new CustomEvent('dsInput', { detail: '1' }));
		await access.completarDireccionConNumero();

		expect(googlePlaces.resolverDireccion).toHaveBeenCalledWith('Calle Mayor', '1');
		expect(component.datos()).toMatchObject({ direccion: 'Calle Mayor', numero: '1', codigoPostal: '28013' });
	});

	function createComponent(
		camposVisibles: readonly DatosPersonaField[],
		datos: DatosPersona = DATOS_PERSONA_VACIOS,
		mostrarErrores = false,
		camposBloqueados: readonly DatosPersonaField[] = []
	): { component: DatosPersonaComponent; fixture: ComponentFixture<DatosPersonaComponent> } {
		const fixture = TestBed.createComponent(DatosPersonaComponent);
		fixture.componentRef.setInput('datos', datos);
		fixture.componentRef.setInput('camposVisibles', camposVisibles);
		fixture.componentRef.setInput('camposBloqueados', camposBloqueados);
		fixture.componentRef.setInput('mostrarErrores', mostrarErrores);
		fixture.detectChanges();
		return { component: fixture.componentInstance, fixture };
	}
});

function stubDsInputNativeElement(): void {
	const DsInputElement = customElements.get('ds-input');
	if (!DsInputElement) throw new Error('ds-input no está registrado en el entorno de pruebas');
	Object.defineProperty(DsInputElement.prototype, 'getInputElement', {
		configurable: true,
		value: async function (this: HTMLElement): Promise<HTMLInputElement> {
			return (this.querySelector('input') as HTMLInputElement | null) ?? document.createElement('input');
		}
	});
}

function getTranslations(): Record<string, unknown> {
	return {
		nif: { label: 'NIF', placeholder: '' },
		nombre: { label: 'Nombre' },
		primerApellido: { label: 'Primer apellido' },
		segundoApellido: { label: 'Segundo apellido' },
		sexo: { label: 'Sexo', hombre: 'Hombre', mujer: 'Mujer' },
		fechaNacimiento: { label: 'Nacimiento' },
		fechaEmisionCarnet: { label: 'Carné' },
		direccion: { label: 'Dirección', placeholder: '' },
		numero: { label: 'Número' },
		piso: { label: 'Piso' },
		bloque: { label: 'Bloque' },
		letra: { label: 'Letra' },
		telefono: { prefijo: 'Prefijo', label: 'Móvil', placeholder: '', sinResultados: 'Sin resultados' },
		email: { label: 'Email', placeholder: '' },
		privacidad: { label: 'Privacidad' },
		errors: {
			required: 'Obligatorio',
			nif: 'NIF inválido',
			fechaNacimiento: 'Nacimiento inválido',
			fechaEmisionCarnet: 'Carné inválido',
			telefono: 'Móvil inválido',
			email: 'Correo inválido',
			privacidad: 'Privacidad obligatoria',
			codigoPostal: 'Código postal inválido'
		}
	};
}
