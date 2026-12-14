import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { ApiCatalogoVersionDto } from '../dtos/catalogo-version.dto';
import { mapCatalogoVersionToVehiculo } from '../mappers/catalogo-version.mapper';
import { BaseApiService } from './base-api.service';

@Injectable({ providedIn: 'root' })
export class CatalogoVersionService extends BaseApiService {
	obtenerPorVersionId(versionId: string): Observable<ReturnType<typeof mapCatalogoVersionToVehiculo>> {
		// Igual que el resto de servicios de catálogo: la app llama siempre al BFF.
		return this.invocarAutos<ApiCatalogoVersionDto>('GET', `catalogo/versiones/${encodeURIComponent(versionId)}`).pipe(
			map(mapCatalogoVersionToVehiculo)
		);
	}
}
