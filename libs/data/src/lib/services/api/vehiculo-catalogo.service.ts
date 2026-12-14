import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ApiVehiculoResponse } from '../../dtos/busqueda-vehiculo.dto';
import { ApiMarcaResponse } from '../../dtos/marca.dto';
import { ApiModeloResponse } from '../../dtos/modelo.dto';
import { mapToBusquedaVehiculoDomain } from '../../mappers/busqueda-vehiculo.mapper';
import { mapToModelosDomain } from '../../mappers/modelo.mapper';

import { BaseApiService, HttpOptions } from '../base-api.service';
import { ApiCarroceriaResponse } from '../../dtos/carroceria.dto';
import { mapToCarroceriasDomain } from '../../mappers/carrocerias.mapper';
import { ApiAccesorioResponse } from '../../dtos/accesorio.dto';

import { mapToAccesoriosDomain } from '../../mappers/accesorio.mapper';
import { AUTOS_API_ENDPOINTS } from './api-endpoints';
import { ApiTipoUsoRequest, ApiTipoUsoResponse } from '../../dtos/tipo-uso.dto';
import { Modelo, Accesorio } from '@mnv-autos/shared';

@Injectable({
	providedIn: 'root'
})
export class VehiculoCatalogoService extends BaseApiService {
	buscarPorMatricula(metodo: 'MATRICULA' | 'BASTIDOR', valor: string): Observable<ApiVehiculoResponse> {
		const options: HttpOptions = {
			headers: { lineaNegocio: 'AU02' },
			params: { [metodo.toLocaleLowerCase()]: valor }
		};
		return this.invocarAutos<ApiVehiculoResponse>('GET', AUTOS_API_ENDPOINTS.vehiculo.busqueda, options).pipe(
			map((dtoData) => mapToBusquedaVehiculoDomain(dtoData))
		);
	}

	obtenerMarcas(tipoVehiculo?: number): Observable<ApiMarcaResponse[]> {
		const options: HttpOptions = {
			headers: { lineaNegocio: 'AU02' },
			params: { tipoVehiculo }
		};
		return this.invocarAutos<ApiMarcaResponse[]>('GET', AUTOS_API_ENDPOINTS.catalogo.marcas, options);
	}

	obtenerModelos(marcaId: string): Observable<Modelo[]> {
		const options: HttpOptions = {
			headers: { marca: marcaId },
			params: { lineaNegocio: 'AU02' }
		};
		return this.invocarAutos<ApiModeloResponse[]>('GET', AUTOS_API_ENDPOINTS.catalogo.modelos, options).pipe(
			map((apiModelos) => mapToModelosDomain(apiModelos))
		);
	}

	obtenerVersionesPorModelo(idModelo: string): Observable<ApiVehiculoResponse> {
		const options: HttpOptions = {
			headers: {
				lineaNegocio: 'AU02',
				'id-modelo': idModelo
			}
		};
		return this.invocarAutos<ApiVehiculoResponse>('GET', AUTOS_API_ENDPOINTS.catalogo.versiones, options);
	}

	obtenerTiposCarrozado(tipoVehiculo: number, codigoActividad: number): Observable<ApiCarroceriaResponse[]> {
		const options: HttpOptions = {
			headers: {
				tipoVehiculo: tipoVehiculo.toString(),
				codigoActividad: codigoActividad.toString()
			}
		};

		return this.invocarAutos<ApiCarroceriaResponse[]>('GET', AUTOS_API_ENDPOINTS.catalogo.tiposCarrozado, options).pipe(
			map((apiCarrozados) => mapToCarroceriasDomain(apiCarrozados))
		);
	}

	obtenerAccesoriosPorVersion(versionId: number): Observable<Accesorio[]> {
		const options: HttpOptions = {
			headers: {
				version: versionId.toString()
			}
		};
		return this.invocarAutos<ApiAccesorioResponse[]>('GET', AUTOS_API_ENDPOINTS.catalogo.accesorios, options).pipe(
			map((apiAccesorios) => mapToAccesoriosDomain(apiAccesorios))
		);
	}

		obtenerTiposUso(payload: ApiTipoUsoRequest): Observable<ApiTipoUsoResponse[]> {
		const options: HttpOptions = {
			headers: { 
				lineaNegocio: 'AU02' 
			},
			body: payload
		};

		return this.invocarAutos<ApiTipoUsoResponse[]>(
			'POST', 
			AUTOS_API_ENDPOINTS.vehiculo.tipoUso, 
			options
		);
	}

}
