import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { AUTO_INSURANCE_CONSTANTS } from '@mnv-autos-clientes/shared';
import { FormaPagoDto } from '../dtos/forma-pago.dto';
import { mapToFormasPago } from '../mappers/forma-pago.mapper';
import { FormasPago } from '../models/forma-pago.model';
import { BaseApiService, HttpOptions } from './base-api.service';

@Injectable({ providedIn: 'root' })
export class P25FormasPagoService extends BaseApiService {
	private readonly _formasPago = signal<FormasPago>({ primerRecibo: [], sucesivos: [] });
	private readonly _cargado = signal(false);
	readonly formasPago = this._formasPago.asReadonly();
	readonly cargado = this._cargado.asReadonly();

	cargarFormasPago(): void {
		this._cargado.set(false);
		const options: HttpOptions = {
			headers: {
				lineaNegocio: AUTO_INSURANCE_CONSTANTS.lineaNegocio,
				codigoMediador: AUTO_INSURANCE_CONSTANTS.codigoMediador
			}
		};
		this.invocarAutos<FormaPagoDto[]>('GET', 'catalogo/forma-pago', options).subscribe({
			next: (response) => {
				this._formasPago.set(mapToFormasPago(response));
				this._cargado.set(true);
			},
			error: (error: HttpErrorResponse) => {
				console.error('Error cargando formas de pago:', error);
				this._formasPago.set({ primerRecibo: [], sucesivos: [] });
				this._cargado.set(true);
			}
		});
	}
}
