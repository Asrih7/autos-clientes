import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from '../base-api.service';
import { AUTOS_API_ENDPOINTS } from './api-endpoints';
import {
	ContratarRequestDto,
	DerogacionRequestDto,
	GestionProyectoRequestDto
} from '../../dtos/gestion-proyecto-request.dto';
import { GestionProyectoResponseDto } from '../../dtos/gestion-proyecto-response.dto';
import { GuardarProyectoResponse, SolicitarDerogacionResponse } from '../../dtos/guardar-proyecto.dto';

@Injectable({
	providedIn: 'root'
})
export class ProduccionApiService extends BaseApiService {
	/**
	 * Dispatches the safe checkout payload to the core insurance gateway.
	 *
	 * @param body Strictly typed layout contract structure.
	 * @returns Observable stream containing response payload data.
	 */
	public contratar(body: ContratarRequestDto): Observable<GestionProyectoResponseDto> {
		return this.invocarAutos<GestionProyectoResponseDto>('POST', AUTOS_API_ENDPOINTS.produccion.contratar, {
			body: body
		});
	}

	/**
	 * Submits a commercial exception request (derogación) for authorized business approval.
	 *
	 * @param body Strongly typed payload containing the core project details and commercial arguments.
	 * @returns Observable stream containing the validation or authorization tracking response data.
	 */
	public solicitarDerogacion(body: DerogacionRequestDto): Observable<SolicitarDerogacionResponse> {
		return this.invocarAutos<SolicitarDerogacionResponse>('POST', AUTOS_API_ENDPOINTS.produccion.solicitarDerogacion, {
			body: body
		});
	}

	/**
	 * Persists the current transaction state configurations to generate a saved project draft quote.
	 *
	 * @param body Baseline common request structure containing all target state domain mappings.
	 * @returns Observable stream containing the saved reference ID and generation response confirmation data.
	 */
	public guardarProyecto(body: GestionProyectoRequestDto): Observable<GuardarProyectoResponse> {
		return this.invocarAutos<GuardarProyectoResponse>('POST', AUTOS_API_ENDPOINTS.produccion.generarProyecto, {
			body: body
		});
	}
}
