import { Injectable } from '@angular/core';
import { Observable, Observer } from 'rxjs';

export interface DatosDomicilioLegacyModel {
	tipoVia: string;
	nombreVia: string;
	numero: string;
	codigoPostal: string;
	provincia: string;
	localidad: string;
}

@Injectable({
	providedIn: 'root'
})
export class GoogleAutocompleteService {
	private googleMapsLoader?: Promise<void>;

	public asociarAutocomplete(inputElement: HTMLInputElement): Observable<DatosDomicilioLegacyModel> {
		return new Observable((observer: Observer<DatosDomicilioLegacyModel>) => {
			let autocompleteInstance: google.maps.places.Autocomplete | undefined;

			this.loadGoogleMapsScript()
				.then(() => {
					if (typeof google === 'undefined' || !google.maps?.places?.Autocomplete) {
						observer.error('Google Maps API or Places library not available.');
						return;
					}

					const autocomplete = new google.maps.places.Autocomplete(inputElement, {
						types: ['address'],
						componentRestrictions: { country: 'ES' }
					});
					autocompleteInstance = autocomplete;

					autocomplete.setFields(['address_components', 'formatted_address', 'name']);

					autocomplete.addListener('place_changed', () => {
						const place = autocomplete.getPlace();
						const parsed = this.parsePlace(place);
						if (parsed) {
							observer.next(parsed);
						}
					});
				})
				.catch((err) => observer.error(err));

			return () => {
				if (autocompleteInstance) {
					google.maps.event.clearInstanceListeners(autocompleteInstance);
				}
			};
		});
	}

	private loadGoogleMapsScript(): Promise<void> {
		if (this.googleMapsLoader) return this.googleMapsLoader;

		const win = window as unknown as { google?: typeof google } & Record<string, unknown>;
		if (win.google?.maps?.places?.Autocomplete) {
			this.googleMapsLoader = Promise.resolve();
			return this.googleMapsLoader;
		}

		this.googleMapsLoader = new Promise((resolve, reject) => {
			const existingScript = document.querySelector<HTMLScriptElement>('script[data-google-maps]');
			if (existingScript) {
				existingScript.addEventListener('load', () => resolve());
				existingScript.addEventListener('error', () => reject(new Error('Failed to load Google Maps script')));
				return;
			}

			const callbackName = `googleMapsCallback_${Math.random().toString(36).slice(2)}`;
			win[callbackName] = () => {
				resolve();
				delete win[callbackName];
			};

			const script = document.createElement('script');
			script.src =
				'https://maps.googleapis.com/maps/api/js?key=AIzaSyAByX_2h0IAdnLtayGagZzap26gGcdc3vw&libraries=places&language=es&callback=' +
				callbackName;
			script.async = true;
			script.defer = true;
			script.setAttribute('data-google-maps', 'true');
			script.addEventListener('error', () => reject(new Error('Failed to load Google Maps script')));
			document.head.appendChild(script);
		});

		return this.googleMapsLoader;
	}

	public parsePlace(place: google.maps.places.PlaceResult): DatosDomicilioLegacyModel | null {
		const components = place?.address_components;
		if (!components || !Array.isArray(components)) return null;

		const getComponent = (type: string): string => {
			const component = components.find(
				(item) => Array.isArray(item.types) && item.types.includes(type)
			);
			return component?.long_name ?? '';
		};

		const formattedAddress = String(place.formatted_address ?? place.name ?? '');
		const formattedParts = formattedAddress
			.split(',')
			.map((part) => part.trim())
			.filter(Boolean);

		const route = getComponent('route') || place.name || formattedParts[0] || '';

		const streetNumber =
			getComponent('street_number') ||
			getComponent('subpremise') ||
			getComponent('premise') ||
			this.getStreetNumberFromText(formattedAddress);

		const postalCode = getComponent('postal_code') || this.getPostalCodeFromText(formattedAddress);

		const locality =
			getComponent('locality') ||
			getComponent('postal_town') ||
			getComponent('sublocality_level_1') ||
			getComponent('sublocality') ||
			getComponent('neighborhood') ||
			getComponent('administrative_area_level_4') ||
			getComponent('administrative_area_level_3') ||
			getComponent('administrative_area_level_2') ||
			this.getLocalityFromText(formattedAddress);

		const province =
			getComponent('administrative_area_level_2') ||
			getComponent('administrative_area_level_1') ||
			getComponent('administrative_area_level_3') ||
			this.getProvinceFromText(formattedParts);

		let tipoVia = '';
		let nombreVia = route.trim();

		// Optional fallback normalization only if explicit prefix matching is found
		const routeTokens = nombreVia.split(' ').filter(Boolean);
		if (routeTokens.length > 1) {
			const firstToken = routeTokens[0];
			const normalizedTipoVia = this.normalizeTipoVia(firstToken);
			if (normalizedTipoVia) {
				tipoVia = normalizedTipoVia;
				nombreVia = routeTokens.slice(1).join(' ');
			}
		}

		return {
			tipoVia,
			nombreVia,
			numero: streetNumber,
			codigoPostal: postalCode,
			provincia: province,
			localidad: locality
		};
	}

	public formatAddress(address: DatosDomicilioLegacyModel): string {
		const street = [address.tipoVia, address.nombreVia, address.numero].filter(Boolean).join(' ').trim();
		const suffix = [address.codigoPostal, address.localidad].filter(Boolean).join(' ');
		return [street, suffix].filter(Boolean).join(', ');
	}

	private normalizeTipoVia(rawTipoVia: string): string {
		if (!rawTipoVia) return '';
		const lookup: Record<string, string> = {
			calle: 'Calle',
			c: 'Calle',
			'c/': 'Calle',
			av: 'Avenida',
			avda: 'Avenida',
			avd: 'Avenida',
			'av.': 'Avenida',
			avenida: 'Avenida',
			plaza: 'Plaza',
			pl: 'Plaza',
			alameda: 'Alameda',
			al: 'Alameda',
			autovia: 'Autovía',
			barrio: 'Barrio',
			camino: 'Camino',
			cm: 'Camino',
			cuesta: 'Cuesta',
			glorieta: 'Glorieta',
			pasaje: 'Pasaje',
			paseo: 'Paseo',
			poligono: 'Polígono',
			polígono: 'Polígono',
			ronda: 'Ronda',
			carretera: 'Carretera',
			cr: 'Carretera',
			travesia: 'Travesía',
			travesía: 'Travesía',
			urbanizacion: 'Urbanización',
			urbanización: 'Urbanización',
			'p.º': 'Paseo',
			carrer: 'Calle'
		};
		const normalized = rawTipoVia.toLowerCase().replace(/[.]/g, '').trim();
		return lookup[normalized] ?? '';
	}

	private getStreetNumberFromText(value: string): string {
		const candidates = Array.from(value.matchAll(/(?:^|[,\s])(\d+[A-Za-z]?)\b/g))
			.map((match) => match[1])
			.filter((candidate) => !/^\d{5}\$/.test(candidate));
		return candidates[0] ?? '';
	}

	private getPostalCodeFromText(value: string): string {
		return value.match(/\b\d{5}\b/)?.[0] ?? '';
	}

	private getLocalityFromText(value: string): string {
		const match = value.match(/\b\d{5}\s+([^,]+)/);
		return match?.[1]?.trim() ?? '';
	}

	private getProvinceFromText(parts: string[]): string {
		if (parts.length < 2) return '';
		return parts[parts.length - 2] ?? '';
	}
}
