import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { createEmptyTelefono, Telefono } from '@mnv-autos/shared';

/**
 * Teléfono tal como lo espera el backend: dígitos con el prefijo del país y sin el signo `+`
 * (p. ej. `34658974562`). Vacío si no hay teléfono.
 */
export function telefonoParaBackend(telefono: Telefono | null | undefined): string {
	return (telefono?.internationalNumber ?? '').replace(/\D/g, '');
}

/**
 * Convierte el teléfono móvil que devuelve el backend (con prefijo de país y sin `+`, p. ej. `34600123456`; también
 * se acepta `+34600123456`) al estado de pantalla. Si no se puede interpretar con prefijo se asume España.
 */
export function mapTelefono(telefonoMovil: string | undefined): Telefono {
	const digitos = (telefonoMovil ?? '').replace(/\D/g, '');
	if (!digitos) return createEmptyTelefono();

	const conPrefijo = parsePhoneNumberFromString(`+${digitos}`);
	const parsed = conPrefijo?.isValid() ? conPrefijo : parsePhoneNumberFromString(digitos, 'ES');
	if (!parsed) return createEmptyTelefono();

	return {
		countryIso: parsed.country ?? 'ES',
		nationalNumber: String(parsed.nationalNumber),
		internationalNumber: parsed.number
	};
}
