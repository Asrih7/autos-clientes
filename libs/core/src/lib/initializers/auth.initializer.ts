import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { AuthSessionService } from '../services/auth-session.service';

/**
 * Inicia sesión antes de arrancar la aplicación.
 * Si falla no impide el arranque (para poder mostrar la pantalla de sesión no iniciada),
 * pero deja {@link AuthSessionService} en 'unauthenticated' y el router no se activa.
 */
export function initializeAuthentication(): Observable<void> {
	return inject(AuthSessionService).iniciarSesion();
}
