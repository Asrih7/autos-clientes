import { inject, Injectable } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { GenerarProyectoResponseDto } from '../dtos/generar-proyecto.dto';
import { mapToGestionProyectoRequestBase } from '../mappers/gestion-proyecto-engine/request-base.engine';
import { CorePersistenceStore } from '../store/+state/core-persistence.store';
import { ContratacionStore } from '../store/+state/contratacion.store';
import { BaseApiService } from './base-api.service';

@Injectable({ providedIn: 'root' })
export class GenerarProyectoService extends BaseApiService {
	private readonly coreStore = inject(CorePersistenceStore);
	private readonly contratacionStore = inject(ContratacionStore);

	guardar(): Observable<GenerarProyectoResponseDto> {
		const request = mapToGestionProyectoRequestBase(this.coreStore.globalSnapshot());
		request.otrosDatos.nombrePresupuesto = 'Presupuesto Web';

		return this.invocarAutos<GenerarProyectoResponseDto>('POST', 'emision/generar-proyecto', { body: request }).pipe(
			tap((proyecto) => this.contratacionStore.guardarProyectoGenerado(proyecto))
		);
	}
}
