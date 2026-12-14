import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService, HttpOptions } from '../base-api.service';
import {
	ConfiguracionCamposApiResponse,
	configuracionProductosApiResponse,
	IniciarProcesoResponse
} from '../../models/configuracion.model';
import { AUTOS_API_ENDPOINTS } from './api-endpoints';

@Injectable({
	providedIn: 'root'
})
export class ConfiguracionApiService extends BaseApiService {
	datosConfiguracionCampos(
		lineaNegocio: string,
		codigoMediador: string,
		combinacionComercial: string,
		precotizado: boolean
	): Observable<ConfiguracionCamposApiResponse[]> {
		const options: HttpOptions = {
			headers: {
				lineaNegocio: lineaNegocio,
				codigoMediador: codigoMediador,
				combinacionComercial: combinacionComercial,
				precotizado: precotizado.toString()
			}
		};
		return this.invocarAutos<ConfiguracionCamposApiResponse[]>(
			'GET',
			AUTOS_API_ENDPOINTS.configuracion.campos,
			options
		);
	}

	datosConfiguracionProductos(
		lineaNegocio: string,
		codigoMediador: string
	): Observable<configuracionProductosApiResponse> {
		const options: HttpOptions = {
			headers: { lineaNegocio: lineaNegocio, codigoMediador: codigoMediador }
		};
		return this.invocarAutos<configuracionProductosApiResponse>(
			'GET',
			AUTOS_API_ENDPOINTS.configuracion.productos,
			options
		);
	}

	public iniciarProceso(codigoMediador: string, canalMediacion?: string): Observable<IniciarProcesoResponse> {
		const options: HttpOptions = {
			headers: {
				lineaNegocio: 'AU02',
				codigoMediador: codigoMediador
			},
			params: {
				canalMediacion: canalMediacion
			}
		};

		return this.invocarAutos<IniciarProcesoResponse>('GET', AUTOS_API_ENDPOINTS.configuracion.iniciarProceso, options);
	}
}
