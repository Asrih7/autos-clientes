import {
	AfterViewInit,
	ChangeDetectionStrategy,
	Component,
	computed,
	ElementRef,
	inject,
	input,
	model,
	OnChanges,
	OnDestroy,
	output,
	signal,
	viewChild
} from '@angular/core';
import type {
	DsCheckboxCustomEvent,
	DsDatepickerCustomEvent,
	DsInputCustomEvent,
	DsRadioGroupCustomEvent,
	DsSelectCustomEvent
} from '@helvetia-design/core';
import {
	DsCheckbox,
	DsCheckboxGroup,
	DsDatepicker,
	DsInput,
	DsRadio,
	DsRadioGroup,
	DsSelect,
	DsSelectOption
} from '@helvetia-design/angular';
import { TranslocoDirective } from '@jsverse/transloco';
import {
	DatosPersona,
	DatosPersonaField,
	esCampoDatosPersonaObligatorio,
	normalizarTelefonoMovil,
	PREFIJOS_TELEFONICOS,
	validarDatosPersona
} from '@mnv-autos-clientes/shared';
import {
	DireccionGoogleSeleccionada,
	GooglePlacesAutocompleteConnection,
	GooglePlacesAutocompleteService
} from '../google-places/google-places-autocomplete.service';

@Component({
	selector: 'lib-datos-persona',
	host: { class: 'w-full' },
	imports: [
		DsCheckbox,
		DsCheckboxGroup,
		DsDatepicker,
		DsInput,
		DsRadio,
		DsRadioGroup,
		DsSelect,
		DsSelectOption,
		TranslocoDirective
		],
		templateUrl: './datos-persona.component.html',
		changeDetection: ChangeDetectionStrategy.OnPush
	})
export class DatosPersonaComponent implements AfterViewInit, OnChanges, OnDestroy {
	private readonly googlePlaces = inject(GooglePlacesAutocompleteService);
	private readonly hostElement = inject<ElementRef<HTMLElement>>(ElementRef);
	private readonly direccionInput = viewChild<unknown, ElementRef<DsInputHost>>('direccionInput', {
		read: ElementRef
	});
	readonly datos = model.required<DatosPersona>();
	readonly camposVisibles = input.required<readonly DatosPersonaField[]>();
	readonly camposBloqueados = input<readonly DatosPersonaField[]>([]);
	readonly solicitarCodigoPostalManual = input(false);
	readonly mostrarErrores = input(false);
	readonly validezChange = output<boolean>();

	protected readonly prefijosTelefonicos = PREFIJOS_TELEFONICOS;
	protected readonly fechaNacimientoPickerListo = signal(false);
	private readonly requiereCodigoPostalManual = signal(false);
	protected readonly mostrarCodigoPostalManual = computed(
		() =>
			this.solicitarCodigoPostalManual() &&
			this.requiereCodigoPostalManual() &&
			Boolean(this.datos().direccion.trim()) &&
			Boolean(this.datos().numero.trim())
	);
	protected readonly resultadoValidacion = computed(() =>
		validarDatosPersona(this.datos(), [
			...this.camposVisibles(),
			...(this.mostrarCodigoPostalManual() ? ['codigoPostal' as const] : [])
		])
	);
	protected readonly fechaNacimientoMinima = getFechaNacimientoMinima();
	protected readonly fechaNacimientoMaxima = getFechaNacimientoMaxima();
	protected readonly fechaEmisionMaxima = formatFechaIso(new Date());
	protected readonly fechaEmisionMinima = computed(() => getFechaCumpleanos18(this.datos().fechaNacimiento));
	private autocompleteConnection?: GooglePlacesAutocompleteConnection;
	private autocompleteInputElement?: HTMLInputElement;
	private viewInicializada = false;
	private destruido = false;
	private direccionSeleccionadaDesdeGoogle = false;
	private direccionBusqueda = '';
	private ultimoNumeroResuelto = '';
	private solicitudDireccion = 0;

	ngOnChanges(): void {
		this.emitirValidez();
		if (this.viewInicializada) {
			queueMicrotask(() => void this.configurarGoogleAutocomplete());
		}
	}

	ngAfterViewInit(): void {
		this.viewInicializada = true;
		void this.configurarGoogleAutocomplete();
		if (this.mostrar('fechaNacimiento')) {
			void customElements.whenDefined('ds-datepicker').then(() => {
				if (!this.destruido) this.fechaNacimientoPickerListo.set(true);
			});
		}
	}

	ngOnDestroy(): void {
		this.destruido = true;
		this.autocompleteConnection?.destroy();
	}

	protected mostrar(campo: DatosPersonaField): boolean {
		return this.camposVisibles().includes(campo);
	}

	protected obligatorio(campo: DatosPersonaField): boolean {
		return campo === 'codigoPostal' ? this.mostrarCodigoPostalManual() : esCampoDatosPersonaObligatorio(campo);
	}

	protected bloqueado(campo: DatosPersonaField): boolean {
		return this.camposBloqueados().includes(campo);
	}

	protected esInvalido(campo: DatosPersonaField): boolean {
		return this.mostrarErrores() && this.resultadoValidacion().camposInvalidos.has(campo);
	}

	protected reaplicarEstadosInvalidos(): void {
		// Algunos controles del design system limpian su estado visual al recibir foco.
		// Resincronizamos todos los campos con la validación, no solo el NIF.
		setTimeout(() => {
			requestAnimationFrame(() => {
				const campos = [
					...this.camposVisibles(),
					...(this.mostrarCodigoPostalManual() ? ['codigoPostal' as const] : [])
				];

				for (const campo of campos) {
					const controles = this.hostElement.nativeElement.querySelectorAll<HTMLElement & { invalid?: boolean }>(
						`#${campo}, [name="${campo}"]`
					);
					const invalido = this.esInvalido(campo);

					for (const control of controles) {
						control.invalid = invalido;
						control.toggleAttribute('invalid', invalido);
					}
				}
			});
		}, 0);
	}

	protected actualizarTexto(campo: CampoTextoDatosPersona, event: DsInputCustomEvent<string | null>): void {
		if (this.bloqueado(campo)) return;
		const rawValue = event.detail ?? '';
		let value = campo === 'telefonoMovil' ? normalizarTelefonoMovil(rawValue) : rawValue;
		if (campo === 'codigoPostal') value = rawValue.replace(/\D/g, '').slice(0, 5);
		if (campo === 'nif' || campo === 'letra') value = value.toUpperCase();

		this.actualizarDatos({ [campo]: value });
	}

	protected actualizarDireccion(event: DsInputCustomEvent<string | null>): void {
		if (this.bloqueado('direccion')) return;

		const direccion = event.detail ?? '';
		const borrarNumero = !direccion.trim() && this.direccionSeleccionadaDesdeGoogle && this.mostrar('numero');
		this.direccionSeleccionadaDesdeGoogle = false;
		this.direccionBusqueda = direccion;
		this.ultimoNumeroResuelto = '';
		this.solicitudDireccion++;
		this.requiereCodigoPostalManual.set(false);
		// Al modificar manualmente la vía, el CP obtenido de la selección anterior deja de ser fiable.
		this.actualizarDatos({ direccion, codigoPostal: '', ...(borrarNumero ? { numero: '' } : {}) });
	}

	protected actualizarNumero(event: DsInputCustomEvent<string | null>): void {
		this.actualizarTexto('numero', event);
		this.ultimoNumeroResuelto = '';
		this.requiereCodigoPostalManual.set(false);
		this.actualizarDatos({ codigoPostal: '' });
	}

	protected async completarDireccionConNumero(): Promise<void> {
		if (!this.direccionSeleccionadaDesdeGoogle) return;

		const { direccion, numero } = this.datos();
		if (!direccion.trim() || !numero.trim() || numero === this.ultimoNumeroResuelto) return;

		const solicitud = ++this.solicitudDireccion;
		const direccionResuelta = await this.googlePlaces.resolverDireccion(this.direccionBusqueda || direccion, numero);
		if (this.destruido || solicitud !== this.solicitudDireccion) return;

		if (direccionResuelta) {
			const direccionCompleta = { ...direccionResuelta, numero: direccionResuelta.numero || numero };
			this.aplicarDireccionGoogle(direccionCompleta, true);
			this.requiereCodigoPostalManual.set(!direccionResuelta.codigoPostal.trim());
			return;
		}

		this.requiereCodigoPostalManual.set(true);
		this.actualizarDatos({ codigoPostal: '' });
	}

	protected actualizarSexo(event: DsRadioGroupCustomEvent<unknown>): void {
		if (this.bloqueado('sexo')) return;

		const value = String(event.detail ?? '');
		this.actualizarDatos({ sexo: value === 'H' || value === 'M' ? value : null });
	}

	protected actualizarFecha(campo: 'fechaNacimiento' | 'fechaEmisionCarnet', event: DsDatepickerCustomEvent<string | null>): void {
		if (this.bloqueado(campo)) return;

		this.actualizarDatos({ [campo]: event.detail ?? '' });
	}

	protected actualizarPaisTelefono(event: DsSelectCustomEvent<string | string[] | null>): void {
		if (this.bloqueado('telefonoMovil')) return;

		const codigoPais = event.detail?.toString() ?? '';
		const opcion = this.prefijosTelefonicos.find((prefijo) => prefijo.codigoPais === codigoPais);
		if (!opcion) return;

		this.actualizarDatos({ paisTelefono: opcion.codigoPais, prefijoTelefono: opcion.prefijo });
	}

	protected actualizarPrivacidad(event: DsCheckboxCustomEvent<boolean>): void {
		if (this.bloqueado('privacidadAceptada')) return;

		this.actualizarDatos({ privacidadAceptada: Boolean(event.detail) });
	}

	private actualizarDatos(cambios: Partial<DatosPersona>): void {
		this.datos.update((datos) => ({ ...datos, ...cambios }));
		this.emitirValidez();
	}

	private emitirValidez(): void {
		this.validezChange.emit(this.resultadoValidacion().valido);
	}

	/** Sitúa el foco en el primer control con error tras una validación de formulario. */
	focusFirstInvalidField(): void {
		const campos = [
			...this.camposVisibles(),
			...(this.mostrarCodigoPostalManual() ? ['codigoPostal' as const] : [])
		];
		const primerCampoInvalido = campos.find((campo) => this.resultadoValidacion().camposInvalidos.has(campo));
		if (!primerCampoInvalido) return;

		const control = document.getElementById(primerCampoInvalido) as DsFocusableControl | null;
		if (!control) return;

		if (typeof control.getInputElement === 'function') {
			void control.getInputElement().then((input) => input.focus());
			return;
		}
		control.focus();
	}

	private aplicarDireccionGoogle(direccionSeleccionada: DireccionGoogleSeleccionada, numeroResuelto = false): void {
		if (this.bloqueado('direccion')) return;

		this.direccionSeleccionadaDesdeGoogle = true;
		this.direccionBusqueda = direccionSeleccionada.direccionBusqueda ?? direccionSeleccionada.direccion;
		if (numeroResuelto) this.ultimoNumeroResuelto = direccionSeleccionada.numero;
		this.requiereCodigoPostalManual.set(false);
		this.actualizarDatos({
			direccion: direccionSeleccionada.direccion,
			codigoPostal: direccionSeleccionada.codigoPostal,
			...(this.mostrar('numero') ? { numero: direccionSeleccionada.numero } : {})
		});
	}

	private async configurarGoogleAutocomplete(): Promise<void> {
		const inputHost = this.direccionInput()?.nativeElement;
		if (!inputHost || this.bloqueado('direccion')) {
			this.autocompleteConnection?.destroy();
			this.autocompleteConnection = undefined;
			this.autocompleteInputElement = undefined;
			return;
		}

		const inputElement = await inputHost.getInputElement();
		if (this.destruido || this.autocompleteInputElement === inputElement) return;

		this.autocompleteConnection?.destroy();
		this.autocompleteConnection = undefined;
		this.autocompleteInputElement = inputElement;
		const connection = await this.googlePlaces.conectarAutocomplete(inputElement, (direccion) => {
			this.aplicarDireccionGoogle(direccion);
			if (direccion.numero && this.mostrar('numero')) void this.completarDireccionConNumero();
		});

		if (this.destruido || this.autocompleteInputElement !== inputElement) {
			connection?.destroy();
			return;
		}
		this.autocompleteConnection = connection ?? undefined;
	}
}

interface DsInputHost extends HTMLElement {
	getInputElement(): Promise<HTMLInputElement>;
}

interface DsFocusableControl extends HTMLElement {
	getInputElement?: () => Promise<HTMLInputElement>;
}

type CampoTextoDatosPersona = Exclude<
	DatosPersonaField,
	'sexo' | 'fechaNacimiento' | 'fechaEmisionCarnet' | 'privacidadAceptada'
>;

function getFechaNacimientoMinima(hoy = new Date()): string {
	const fecha = new Date(hoy.getFullYear() - 100, hoy.getMonth(), hoy.getDate() + 1);
	return formatFechaIso(fecha);
}

function getFechaNacimientoMaxima(hoy = new Date()): string {
	return formatFechaIso(new Date(hoy.getFullYear() - 18, hoy.getMonth(), hoy.getDate()));
}

function getFechaCumpleanos18(fechaNacimiento: string): string | undefined {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaNacimiento);
	if (!match) return undefined;

	const nacimiento = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
	if (
		nacimiento.getFullYear() !== Number(match[1]) ||
		nacimiento.getMonth() !== Number(match[2]) - 1 ||
		nacimiento.getDate() !== Number(match[3])
	) {
		return undefined;
	}

	return formatFechaIso(new Date(nacimiento.getFullYear() + 18, nacimiento.getMonth(), nacimiento.getDate()));
}

function formatFechaIso(fecha: Date): string {
	const year = fecha.getFullYear();
	const month = String(fecha.getMonth() + 1).padStart(2, '0');
	const day = String(fecha.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}
