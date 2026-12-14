import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { BaseApiService, HttpOptions } from '../base-api.service';
import { ProyectoRecuperadoDto } from '../../dtos/proyecto-recuperado.dto';
import { AUTOS_API_ENDPOINTS } from './api-endpoints';
import { ProyectoGuardado } from '../../models/recuperacion-proyectos-view.model';

@Injectable({
	providedIn: 'root'
})
export class RecuperacionProyectoApiService extends BaseApiService {
	EJEMPLOS: ReadonlyArray<Omit<ProyectoGuardado, 'fecha'>> = [
		{
			numero: '561810',
			producto: 'auto',
			documento: 'X0000001A',
			nombre: 'Auto familiar',
			estado: 'guardado',
			prima: 378.64
		},
		{
			numero: '562233',
			producto: 'auto',
			documento: '00000000T',
			nombre: 'Renovación coche',
			estado: 'guardado',
			prima: null
		},
		{
			numero: '562236',
			producto: 'moto',
			documento: 'B00000000',
			nombre: 'Moto urbana',
			estado: 'guardado',
			prima: null
		},
		{
			numero: '561084',
			producto: 'auto',
			documento: 'X0000004D',
			nombre: 'Segundo vehículo',
			estado: 'incompleto',
			prima: null
		},
		{
			numero: '562734',
			producto: 'moto',
			documento: 'X0000005E',
			nombre: 'Moto de paseo',
			estado: 'guardado',
			prima: 153.04
		},
		{
			numero: '564121',
			producto: 'auto',
			documento: 'Y0000001F',
			nombre: 'Coche nuevo',
			estado: 'guardado',
			prima: 421.19
		}
	];

	PROYECTOS_MOCK: readonly ProyectoGuardado[] = this.EJEMPLOS.map((ej, i) => ({
		...ej,
		fecha: `2026-${String((i % 6) + 1).padStart(2, '0')}-${String((i % 25) + 1).padStart(2, '0')}`
	}));

	public obtenerProyectoGuardado(numeroProyecto: string): Observable<ProyectoRecuperadoDto> {
		const options: HttpOptions = {
			params: {
				idCotizacion: numeroProyecto
			}
		};

		const endpointUrl = AUTOS_API_ENDPOINTS.recuperacion.obtenerProyecto;

		return this.invocarAutos<ProyectoRecuperadoDto>('GET', endpointUrl, options);
	}

	public obtenerListadoProyectos(filtroBusqueda?: string, useMock = true): Observable<readonly ProyectoGuardado[]> {
		if (useMock) {
			return of(this.PROYECTOS_MOCK);
		}

		const options: HttpOptions = {
			headers: { lineaNegocio: 'AU02' },
			params: filtroBusqueda ? { buscar: filtroBusqueda } : undefined
		};

		return this.invocarAutos<ProyectoGuardado[]>('GET', AUTOS_API_ENDPOINTS.recuperacion.listarProyectos, options);
	}
}
