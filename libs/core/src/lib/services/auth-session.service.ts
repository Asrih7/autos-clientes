import { HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, map, Observable, of } from 'rxjs';
import { AuthHttpService } from '../auth-http/auth-http.service';

export type AuthSessionStatus = 'unknown' | 'authenticated' | 'unauthenticated';

const ACCESS_TOKEN_KEY = 'mnv_autos_auth_token';
const REFRESH_TOKEN_KEY = 'mnv_autos_refresh_token';

/**
 * Estado de la sesión de la aplicación.
 *
 * Mientras no haya sesión válida la aplicación no debe mostrar ni activar ninguna ruta:
 * el componente raíz sólo renderiza el router cuando {@link isAuthenticated} es true.
 * Cuando la sesión llegue ya iniciada desde fuera, sólo cambia el origen de
 * {@link iniciarSesion}; el resto (bloqueo, reintento, caducidad) se mantiene.
 */
@Injectable({ providedIn: 'root' })
export class AuthSessionService {
	private readonly authHttp = inject(AuthHttpService);

	private readonly _status = signal<AuthSessionStatus>('unknown');
	private readonly _error = signal<string | null>(null);

	readonly status = this._status.asReadonly();
	/** Motivo del último fallo de sesión (texto del servidor si existe). */
	readonly error = this._error.asReadonly();
	readonly isAuthenticated = computed(() => this._status() === 'authenticated');

	/**
	 * Inicia sesión con la cuenta técnica y guarda los tokens.
	 * Nunca falla: un error deja la sesión en 'unauthenticated' con su motivo.
	 */
	iniciarSesion(): Observable<void> {
		return this.authHttp.loginConAplicacionOrigen().pipe(
			map((response) => {
				const accessToken = response?._embedded?.access_token;
				if (!accessToken) {
					throw new Error('La respuesta de autenticación no incluye token de acceso');
				}
				sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
				const refreshToken = response._embedded.refresh_token;
				if (refreshToken) {
					sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
				}
				this.marcarAutenticada();
			}),
			catchError((error: unknown) => {
				console.error('[AuthSession] No se pudo iniciar sesión:', error);
				this.invalidar(error);
				return of(undefined);
			})
		);
	}

	marcarAutenticada(): void {
		this._error.set(null);
		this._status.set('authenticated');
	}

	/** Descarta los tokens y bloquea la aplicación indicando el motivo. */
	invalidar(error?: unknown): void {
		sessionStorage.removeItem(ACCESS_TOKEN_KEY);
		sessionStorage.removeItem(REFRESH_TOKEN_KEY);
		this._error.set(this.describirError(error));
		this._status.set('unauthenticated');
	}

	private describirError(error: unknown): string | null {
		if (error instanceof HttpErrorResponse) {
			const descripcion = (error.error as { _message?: { description?: string } } | null)?._message?.description;
			if (descripcion) return descripcion;
			return error.status === 0 ? 'Sin conexión con el servidor' : `HTTP ${error.status} ${error.statusText}`.trim();
		}
		if (error instanceof Error) return error.message;
		return null;
	}
}
