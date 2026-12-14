import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, map, shareReplay } from 'rxjs/operators';
import { BuscarDatosClienteRequest, BuscarDatosClienteResponse } from '../../dtos/cliente.dto';
import type { GestionProyectoRequestDto } from '../../dtos/gestion-proyecto-request.dto';
import { BuscarPaisRequest, PaisDto } from '../../dtos/pais.dto';
import {
	BuscarProvinciaRequest,
	mapProvinciasToLookup,
	ProvinciaDto,
	ProvinciasPorCodigo
} from '../../dtos/provincia.dto';
import { BaseApiService } from '../base-api.service';
import { AUTOS_API_ENDPOINTS } from './api-endpoints';

/** Body de validar-cotizar: identificador, mediador y tomador, más el segmento obligatorio. */
export type ValidarCotizarRequestDto = Pick<GestionProyectoRequestDto, 'identificadorEmision' | 'mediador' | 'tomador'> & {
	segmentoValidacion: string;
};

@Injectable({
	providedIn: 'root'
})
export class ClienteApiService extends BaseApiService {
	private provinciasPorCodigo$?: Observable<ProvinciasPorCodigo>;

	public buscarPaises(): Observable<PaisDto[]> {
		const payload: BuscarPaisRequest = { usuario: '', aplicacion: '', descripcionPais: '%' };
		return this.invocarAutos<PaisDto[]>('POST', AUTOS_API_ENDPOINTS.cliente.buscarPais, { body: payload });
	}

	public buscarProvincias(): Observable<ProvinciaDto[]> {
		const payload: BuscarProvinciaRequest = { usuario: '', aplicacion: '', descripcionProvincia: '%' };
		return this.invocarAutos<ProvinciaDto[]>('POST', AUTOS_API_ENDPOINTS.cliente.buscarProvincia, { body: payload });
	}

	public obtenerProvinciasPorCodigo(): Observable<ProvinciasPorCodigo> {
		this.provinciasPorCodigo$ ??= this.buscarProvincias().pipe(
			map((provincias) => mapProvinciasToLookup(provincias)),
			catchError(() => {
				this.provinciasPorCodigo$ = undefined;
				return of(new Map<string, string>() as ProvinciasPorCodigo);
			}),
			shareReplay(1)
		);
		return this.provinciasPorCodigo$;
	}

	public buscarDatosCliente(documento: string): Observable<BuscarDatosClienteResponse> {
		const payload: BuscarDatosClienteRequest = {
			documento,
			codCiaDgs: 'C0031', //  Constant: DGS Company Identification
			mediador: 'B24242067', //  Constant: Mediator/Broker Account Identification
			usuario: 'PORTAL2103', //  Constant: Functional API Username Gateway Token
			nombre: '',
			apellido1: '',
			apellido2: '',
			razonSocial: '',
			telefono: '',
			email: '',
			puntoVenta: '',
			csb: '',
			oficina: '',
			aplicacion: '',
			consultarProspect: '',
			idioma: ''
		};

		return this.invocarAutos<BuscarDatosClienteResponse>('POST', AUTOS_API_ENDPOINTS.cliente.buscarDatosCliente, {
			body: payload
		});
	}

	/**
	 * Valida los datos del cliente antes de avanzar. Con guardar=false no persiste nada.
	 * Los errores HTTP llegan como HttpErrorResponse.
	 */
	public validarCotizar(body: ValidarCotizarRequestDto): Observable<unknown> {
		return this.invocarAutos<unknown>('POST', AUTOS_API_ENDPOINTS.cliente.validarCotizar, {
			body: body,
			headers: { guardar: false, canalMediacion: 'MEDI' }
		});
	}
}
