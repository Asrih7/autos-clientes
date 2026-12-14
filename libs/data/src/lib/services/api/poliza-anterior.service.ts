import { inject, Injectable, InjectionToken } from '@angular/core';
import { delay, map, Observable, of } from 'rxjs';
import { ApiPolizaAnteriorResponse } from '../../dtos/poliza-anterior.dto';
import { mapToPolizaAnteriorDomain } from '../../mappers/poliza-anterior.mapper';
import { PolizaAnterior } from '../../models/poliza-anterior.model';
import { BaseApiService } from '../base-api.service';
import { AUTOS_API_ENDPOINTS } from './api-endpoints';

export interface PolizaAnteriorLookup {
	consultar(codigoCompania: string, ultimosDigitos: string): Observable<PolizaAnterior>;
}

// PENDIENTE SISNET: respuesta simulada mientras no exista el endpoint (mismo criterio que TEMP_MOCKS).
export const POLIZA_ANTERIOR_MOCK: ApiPolizaAnteriorResponse = { aniosCompania: '3', numeroSiniestros: '0' };

@Injectable({ providedIn: 'root' })
export class PolizaAnteriorStubService implements PolizaAnteriorLookup {
	consultar(): Observable<PolizaAnterior> {
		return of(mapToPolizaAnteriorDomain(POLIZA_ANTERIOR_MOCK)).pipe(delay(300));
	}
}

@Injectable({ providedIn: 'root' })
export class PolizaAnteriorApiService extends BaseApiService implements PolizaAnteriorLookup {
	consultar(codigoCompania: string, ultimosDigitos: string): Observable<PolizaAnterior> {
		return this.invocarAutos<ApiPolizaAnteriorResponse>('GET', AUTOS_API_ENDPOINTS.poliza.anterior, {
			params: { codigoCompania, ultimosDigitos }
		}).pipe(map(mapToPolizaAnteriorDomain));
	}
}

/**
 * Mientras no exista el endpoint de póliza anterior (PENDIENTE SISNET) la verificación del seguro siempre
 * pasa y no se compara con la póliza consultada.
 * TODO(SISNET): proveer `false` (o retirar el token) cuando el servicio real sustituya al stub.
 */
export const POLIZA_VERIFICACION_SIMULADA = new InjectionToken<boolean>('POLIZA_VERIFICACION_SIMULADA', {
	providedIn: 'root',
	factory: () => true
});

/** Para activar el endpoint real basta con cambiar el factory a `inject(PolizaAnteriorApiService)`. */
export const POLIZA_ANTERIOR_LOOKUP = new InjectionToken<PolizaAnteriorLookup>('POLIZA_ANTERIOR_LOOKUP', {
	providedIn: 'root',
	factory: () => inject(PolizaAnteriorStubService)
});
