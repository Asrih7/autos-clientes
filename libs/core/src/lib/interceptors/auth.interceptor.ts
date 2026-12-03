import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, throwError, switchMap, BehaviorSubject, filter, take, finalize } from 'rxjs';
import { AuthHttpService } from '../auth-http/auth-http.service';
import { API_CONFIG_TOKEN } from '@mnv-autos-clientes/shared';
import { isTokenExpired } from '../utils/jwt.helper';
import { ApiAuthResponse } from '../models/auth.model';
import { AuthSessionService } from '../services/auth-session.service';

let isRefreshingToken = false;
const refreshTokenSubject: BehaviorSubject<string | null> = new BehaviorSubject<string | null>(null);

export const authInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> => {
  const authService = inject(AuthHttpService);
  const session = inject(AuthSessionService);
  const config = inject(API_CONFIG_TOKEN);

  if (req.url.includes(config.apiPaths.login)) {
    return next(req);
  }

  /** Descarta la sesión: la app queda bloqueada con el motivo (ver AuthSessionService). */
  const evictAuthSession = (reason?: unknown): void => {
    session.invalidar(reason);
    refreshTokenSubject.next(null);
  };

  /** Reenvía la petición con el token nuevo; un 401 aquí significa que la sesión ya no es recuperable. */
  const retryWithToken = (request: HttpRequest<unknown>, tokenStr: string): Observable<HttpEvent<unknown>> =>
    next(cloneWithToken(request, tokenStr)).pipe(
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          evictAuthSession(error);
        }
        return throwError(() => error);
      })
    );

  const cloneWithToken = (request: HttpRequest<unknown>, tokenStr: string): HttpRequest<unknown> => {
    // 'x-token' lo exige el BFF (mnv-bff-autos-sb); 'Authorization' se mantiene para mnv-seguridad-sb.
    return request.clone({
      headers: request.headers
        .set('Authorization', `Bearer ${tokenStr}`)
        .set('x-token', tokenStr)
    });
  };

  /**
   * Queues concurrent requests while a single re-authentication call executes.
   */
  const handleTokenRefreshQueue = (currentRequest: HttpRequest<unknown>): Observable<HttpEvent<unknown>> => {
    if (!isRefreshingToken) {
      isRefreshingToken = true;
      refreshTokenSubject.next(null); // Clear previous buffer stream

      console.warn('[Auth Interceptor] Queue Lock Acquired: Fetching a single token for all pending operations...');

      return authService.loginConAplicacionOrigen().pipe(
        // Fallo del propio login: la sesión no se puede recuperar.
        catchError((err) => {
          evictAuthSession(err);
          return throwError(() => err);
        }),
        switchMap((response: ApiAuthResponse) => {
          const newToken = response?._embedded?.access_token;
          const newRefresh = response?._embedded?.refresh_token;

          if (newToken) {
            sessionStorage.setItem('mnv_autos_auth_token', newToken);
            if (newRefresh) sessionStorage.setItem('mnv_autos_refresh_token', newRefresh);
            session.marcarAutenticada();

            // Release the queue lock and dispatch the new token to all waiting streams
            refreshTokenSubject.next(newToken);
            return retryWithToken(currentRequest, newToken);
          }

          const sinToken = new Error('auth.errors.silentRefreshFailed');
          evictAuthSession(sinToken);
          return throwError(() => sinToken);
        }),
        finalize(() => {
          // Release the concurrency lock parameter unconditionally when finished
          isRefreshingToken = false;
        })
      );
    } else {
      // QUEUE BUFFER: If a refresh is already running, wait for the Subject stream to emit the token
      return refreshTokenSubject.pipe(
        filter((token) => token !== null),
        take(1),
        switchMap((validToken) => retryWithToken(currentRequest, validToken))
      );
    }
  };

  const token = sessionStorage.getItem('mnv_autos_auth_token');

  // ESTRATEGIA 1: SILENT REFRESH PROACTIVO (Intercepts expired tokens before flight)
  if (token && isTokenExpired(token)) {
    console.warn('[Auth Interceptor] Proactive check: Token expired. Redirecting request to Queue handler...');
    return handleTokenRefreshQueue(req);
  }

  // ESTRATEGIA 2: SILENT REFRESH REACTIVO (Handles unexpected 401 exceptions mid-flight).
  // Aplica también sin token guardado: cualquier 401 intenta renovar y, si no es recuperable, bloquea la app.
  return next(token ? cloneWithToken(req, token) : req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        console.warn('[Auth Interceptor] Reactive check: Caught 401. Redirecting request to Queue handler...');
        return handleTokenRefreshQueue(req);
      }
      return throwError(() => error);
    })
  );
};
