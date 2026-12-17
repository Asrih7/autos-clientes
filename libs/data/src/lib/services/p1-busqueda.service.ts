import { HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { NotificationBusService } from '@mnv-autos-clientes/shared';
import { Observable, of, throwError } from 'rxjs';
import { map, switchMap, tap } from 'rxjs/operators';
import { ApiVehiculoResponse } from '../dtos/busqueda-vehiculo.dto';
import { ValidacionMatriculaResult, ValidacionMatriculaResponse } from '../dtos/validacion-vehiculo.dto';
import { mapToBusquedaVehiculoDomain } from '../mappers/busqueda-vehiculo.mapper';
import { BusquedaVehiculo } from '../models/busqueda-vehiculo.model';
import { VehiculoStore } from '../store/+state/vehiculo.store';
import { BaseApiService, HttpOptions } from './base-api.service';

export type MetodoBusqueda = 'matricula' | 'bastidor';

@Injectable({ providedIn: 'root' })
export class P1BusquedaService extends BaseApiService {
	private readonly vehiculoStore = inject(VehiculoStore);
	private readonly notifyBus = inject(NotificationBusService);

	private readonly _errorMsg = signal<string | null>(null);
	readonly errorMsg = this._errorMsg.asReadonly();

	buscarVehiculo(metodo: MetodoBusqueda, valor: string): Observable<BusquedaVehiculo> {
		this._errorMsg.set(null);

		return this.consultarVehiculo(metodo, valor).pipe(
			tap(({ vehiculo, valorNormalizado }) => {
				if (metodo === 'matricula') this.vehiculoStore.guardarMatriculaProcesada(valorNormalizado);

				this.vehiculoStore.confirmarVehiculoMatriculado(
					vehiculo,
					metodo === 'matricula' ? valorNormalizado : undefined
				);
				this.notifyBus.emit('tarificacion.step1.notification_messages.success_200', 'success', 3000, true);
			}),
			map(({ vehiculo }) => vehiculo),
			tap({ error: (error) => this.manejarErrorBusqueda(error) })
		);
	}

	/** Consulta reutilizable sin modificar el store ni el tipo de flujo. */
	consultarVehiculoPorMatricula(matricula: string): Observable<BusquedaVehiculo> {
		const valorNormalizado = matricula.trim().toUpperCase();
		const options: HttpOptions = {
			headers: { lineaNegocio: 'AU02' },
			params: { matricula: valorNormalizado }
		};

		return this.invocarAutos<ApiVehiculoResponse>('GET', '/vehiculo/busqueda', options).pipe(
			map((dtoData) => mapToBusquedaVehiculoDomain(dtoData))
		);
	}

	validarMatricula(matricula: string): Observable<ValidacionMatriculaResult> {
		return this.invocarAutos<ValidacionMatriculaResponse>('GET', '/vehiculo/validar-matricula', {
			headers: { matricula },
			params: { codigoPais: 'ES', matriculaPersonalizada: '' }
		}).pipe(map((response) => response?.body?.validaMatricula ?? response));
	}

	private consultarVehiculo(
		metodo: MetodoBusqueda,
		valor: string
	): Observable<{ vehiculo: BusquedaVehiculo; valorNormalizado: string }> {
		const formattedValue = valor.trim().toUpperCase();
		const valorNormalizado$ =
			metodo === 'matricula'
				? this.validarMatricula(formattedValue).pipe(
						switchMap((resultado) =>
							resultado.valida === false
								? throwError(() => new Error('Matrícula no válida'))
								: of(resultado.matriculaNormalizada || formattedValue)
						)
				  )
				: of(valor);

		return valorNormalizado$.pipe(
			switchMap((valorNormalizado) => {
				const options: HttpOptions = {
					headers: { lineaNegocio: 'AU02' },
					params: { [metodo]: valorNormalizado }
				};

				return this.invocarAutos<ApiVehiculoResponse>('GET', '/vehiculo/busqueda', options).pipe(
					map((dtoData) => ({ vehiculo: mapToBusquedaVehiculoDomain(dtoData), valorNormalizado }))
				);
			})
		);
	}

	private manejarErrorHttp(err: unknown): void {
		if (!(err instanceof HttpErrorResponse)) return;

		console.error('Error al buscar vehículo:', err);
		const translationPath =
			err.status === 404
				? 'tarificacion.step1.notification_messages.not_found_404'
				: 'tarificacion.step1.notification_messages.generic_error';

		this._errorMsg.set(translationPath);
		this.notifyBus.emit(translationPath, 'error', undefined, true);
	}

	private manejarErrorBusqueda(err: unknown): void {
		if (err instanceof Error && err.message === 'Matrícula no válida') {
			const translationPath = 'tarificacion.step1.notification_messages.invalid_plate';
			this._errorMsg.set(translationPath);
			this.notifyBus.emit(translationPath, 'error', undefined, true);
			return;
		}

		this.manejarErrorHttp(err);
	}

	limpiarErrores(): void {
		this._errorMsg.set(null);
	}
}
