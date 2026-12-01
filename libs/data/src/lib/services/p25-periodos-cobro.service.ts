import { HttpErrorResponse } from '@angular/common/http';
import { Injectable, signal } from '@angular/core';
import { AUTO_INSURANCE_CONSTANTS } from '@mnv-autos-clientes/shared';
import { BaseApiService, HttpOptions } from './base-api.service';

export interface PeriodoCobro {
	codigo: string;
	descripcion: string;
}

@Injectable({ providedIn: 'root' })
export class P25PeriodosCobroService extends BaseApiService {
	private readonly _periodosCobro = signal<PeriodoCobro[]>([]);
	private readonly _error = signal(false);

	readonly periodosCobro = this._periodosCobro.asReadonly();
	readonly error = this._error.asReadonly();

	cargarPeriodosCobro(): void {
		if (this._periodosCobro().length) return;

		this._error.set(false);
		const options: HttpOptions = {
			headers: { lineaNegocio: AUTO_INSURANCE_CONSTANTS.lineaNegocio }
		};

		this.invocarAutos<PeriodoCobro[]>('GET', 'catalogo/periodo-cobro', options).subscribe({
			next: (periodosCobro) => this._periodosCobro.set(periodosCobro),
			error: (error: HttpErrorResponse) => {
				console.error('Error cargando períodos de cobro:', error);
				this._error.set(true);
			}
		});
	}
}
