import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ValidacionMatriculaResponse, ValidacionMatriculaResult } from '../../dtos/validacion-matricula.dto';
import { BaseApiService } from '../base-api.service';
import { AUTOS_API_ENDPOINTS } from './api-endpoints';

@Injectable({ providedIn: 'root' })
export class ValidacionMatriculaService extends BaseApiService {
	validar(matricula: string): Observable<ValidacionMatriculaResult> {
		return this.invocarAutos<ValidacionMatriculaResponse>('GET', AUTOS_API_ENDPOINTS.vehiculo.validarMatricula, {
			headers: { matricula },
			params: { codigoPais: 'ES', matriculaPersonalizada: '' }
		}).pipe(map((response) => response?.body?.validaMatricula ?? response));
	}
}
