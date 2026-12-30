import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ContratarResponseDto } from '../dtos/contratar.dto';
import { mapToContratarRequest } from '../mappers/contratar.mapper';
import { ContratacionStore } from '../store/+state/contratacion.store';
import { CorePersistenceStore } from '../store/+state/core-persistence.store';
import { BaseApiService } from './base-api.service';

@Injectable({ providedIn: 'root' })
export class ContratarService extends BaseApiService {
	private readonly coreStore = inject(CorePersistenceStore);
	private readonly contratacionStore = inject(ContratacionStore);

	contratar(): Observable<ContratarResponseDto> {
		const request = mapToContratarRequest(this.coreStore.globalSnapshot());
		return this.invocarAutos<ContratarResponseDto>('POST', 'emision/contratar', { body: request }).pipe(
			tap((respuesta) => this.contratacionStore.guardarContratacionRealizada(respuesta))
		);
	}
}
