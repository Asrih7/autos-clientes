import {
	Component,
	computed,
	effect,
	ElementRef,
	inject,
	InjectionToken,
	input,
	OnDestroy,
	output,
	signal,
	untracked,
	viewChild
} from '@angular/core';
import { BalHeading, BalField, BalFieldLabel, BalFieldControl, BalInput } from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { Observable, Subscription } from 'rxjs';

/**
 * Isolated flat UI structural contract for address data.
 */
export interface DireccionUiState {
	busquedaGoogle: string;
	codigoPostal: string;
	provincia: string;
	localidad: string;
	tipoVia: string;
	nombreVia: string;
	numero: string;
	otros?: string;
}

/**
 * Abstract interface layout defining what an autocomplete service engine must provide.
 */
export type DireccionAutocompletada = Omit<DireccionUiState, 'busquedaGoogle' | 'otros'>;

export interface IUiAutocompleteEngine {
	asociarAutocomplete(inputElement: HTMLInputElement): Observable<DireccionAutocompletada>;
	formatAddress(parsedData: DireccionAutocompletada): string;
}

export type TituloNivel = 'h3' | 'h4' | 'h5';

const DIRECCION_AUTOCOMPLETADA_VACIA: DireccionAutocompletada = {
	codigoPostal: '',
	provincia: '',
	localidad: '',
	tipoVia: '',
	nombreVia: '',
	numero: ''
};

/**
 * Dependency Injection token to decouple the shared component from the specific Google service.
 */
export const UI_AUTOCOMPLETE_ENGINE = new InjectionToken<IUiAutocompleteEngine>('UiAutocompleteEngine');

@Component({
	selector: 'lib-direccion-cliente',
	imports: [BalHeading, BalField, BalFieldLabel, BalFieldControl, BalInput, TranslocoDirective],
	templateUrl: './direccion-cliente.component.html',
	styleUrl: './direccion-cliente.component.scss'
})
export class DireccionClienteComponent implements OnDestroy {
	public direccion = input.required<DireccionUiState>();
	public direccionChange = output<Partial<DireccionUiState>>();
	public translationPrefix = input<string>('features.cliente.sections');
	/** Título opcional del bloque (ya traducido). Sin título no se pinta cabecera. */
	public titulo = input<string | null>(null);
	public tituloNivel = input<TituloNivel>('h3');
	public columnClass = input<string>('is-3 mobile:is-12');
	/** Clases de columna temporaria solo del campo Dirección (p. ej. `is-12` para ocupar toda la fila). Por defecto usa `columnClass`. */
	public busquedaColumnClass = input<string | null>(null);

	// Inject the abstract engine instead of GoogleAutocompleteService directly
	private autocompleteEngine = inject(UI_AUTOCOMPLETE_ENGINE, { optional: true });
	private autocompleteInputRef = viewChild('autocompleteInput', { read: ElementRef<HTMLElement> });
	private autocompleteSub?: Subscription;
	private isAutocompleteInitialized = false;
	private readonly autocompletadoDeGoogle = signal<{
		busquedaGoogle: string;
		codigoPostal: string;
		provincia: string;
		localidad: string;
	} | null>(null);
	/** El texto de búsqueda sigue siendo el que devolvió Google en el último autocompletado. */
	private readonly autocompletadoVigente = computed(() => {
		const autocompletado = this.autocompletadoDeGoogle();
		return !!autocompletado && autocompletado.busquedaGoogle === this.direccion().busquedaGoogle;
	});
	/** Solo se bloquean los campos que Google informó; los vacíos siguen editables. */
	protected readonly bloqueado = computed(() => {
		const autocompletado = this.autocompletadoVigente() ? this.autocompletadoDeGoogle() : null;
		return {
			codigoPostal: !!autocompletado?.codigoPostal,
			provincia: !!autocompletado?.provincia,
			localidad: !!autocompletado?.localidad
		};
	});

	constructor() {
		effect(() => {
			const direccion = this.direccion();
			untracked(() => {
				if (this.autocompletadoDeGoogle() || !direccion.busquedaGoogle?.trim() || !direccion.nombreVia?.trim()) return;
				this.autocompletadoDeGoogle.set({
					busquedaGoogle: direccion.busquedaGoogle,
					codigoPostal: direccion.codigoPostal?.trim() ?? '',
					provincia: direccion.provincia?.trim() ?? '',
					localidad: direccion.localidad?.trim() ?? ''
				});
			});
		});

		effect(() => {
			const wrapper = this.autocompleteInputRef();
			if (wrapper?.nativeElement && !this.isAutocompleteInitialized && this.autocompleteEngine) {
				this.setupAutocomplete(wrapper.nativeElement);
			}
		});
	}

	ngOnDestroy(): void {
		this.autocompleteSub?.unsubscribe();
	}

	protected onInput(event: CustomEvent<string | number | null | undefined>): void {
		const target = event.target as HTMLInputElement | null;
		const inputValue = String(event.detail ?? target?.value ?? '').trim();

		if (!inputValue) {
			this.autocompletadoDeGoogle.set(null);
			this.direccionChange.emit({ ...DIRECCION_AUTOCOMPLETADA_VACIA, busquedaGoogle: '' });
			return;
		}

		// Editar el texto tras autocompletar invalida los datos derivados de Google.
		const eraAutocompletado = this.autocompletadoVigente();
		this.autocompletadoDeGoogle.set(null);
		this.direccionChange.emit(
			eraAutocompletado
				? { ...DIRECCION_AUTOCOMPLETADA_VACIA, busquedaGoogle: inputValue }
				: { busquedaGoogle: inputValue }
		);

		if (!this.isAutocompleteInitialized && this.autocompleteEngine) {
			const wrapper = this.autocompleteInputRef();
			if (wrapper?.nativeElement) {
				this.setupAutocomplete(wrapper.nativeElement);
			}
		}
	}

	private async setupAutocomplete(
		hostElement: HTMLElement & { componentOnReady?: () => Promise<unknown> }
	): Promise<void> {
		const engine = this.autocompleteEngine;
		if (!engine) return;
		this.isAutocompleteInitialized = true;
		this.autocompleteSub?.unsubscribe();

		await hostElement.componentOnReady?.();

		let inputElement = hostElement.querySelector?.('input') as HTMLInputElement | null;
		if (!inputElement && hostElement.shadowRoot) {
			inputElement = hostElement.shadowRoot.querySelector('input');
		}

		if (!inputElement && hostElement instanceof HTMLInputElement) {
			inputElement = hostElement;
		}

		if (!inputElement) {
			this.isAutocompleteInitialized = false;
			return;
		}

		this.autocompleteSub = engine.asociarAutocomplete(inputElement).subscribe({
			next: (parsed) => {
				const fullAddressText = engine.formatAddress(parsed);
				this.autocompletadoDeGoogle.set({
					busquedaGoogle: fullAddressText,
					codigoPostal: parsed.codigoPostal?.trim() ?? '',
					provincia: parsed.provincia?.trim() ?? '',
					localidad: parsed.localidad?.trim() ?? ''
				});

				this.direccionChange.emit({
					busquedaGoogle: fullAddressText,
					codigoPostal: parsed.codigoPostal,
					provincia: parsed.provincia,
					localidad: parsed.localidad,
					nombreVia: parsed.nombreVia,
					tipoVia: parsed.tipoVia,
					numero: parsed.numero
				});
			},
			error: (err) => {
				console.error('Autocomplete Binding failed:', err);
				this.isAutocompleteInitialized = false;
			}
		});
	}
}
