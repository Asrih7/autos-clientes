import { Injectable, signal, inject, DestroyRef, effect } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { DatosConfiguracionTransversal } from '../models/configuracion.model';
import { ConfiguracionApiService } from '../services/api/configuracion-api.service';

const TRANSVERSAL_STORAGE_KEY = 'MNV_AUTOS_TRANSVERSAL_CONFIG';

export interface ConfiguracionInicialParams {
	lineaNegocio: string;
	codigoMediador: string;
	combinacionComercial: string;
	precotizado: boolean;
}

@Injectable({
	providedIn: 'root'
})
export class ConfiguracionTransversalStore {
	private readonly configuracionApi = inject(ConfiguracionApiService);
	private readonly destroyRef = inject(DestroyRef);

	private readonly _datosConfiguracionTransversal = signal<DatosConfiguracionTransversal | null>(null);
	public readonly datosConfiguracionTransversal = this._datosConfiguracionTransversal.asReadonly();

	constructor() {
		// Attempt to restore data from its own isolated sessionStorage key first
		this.loadFromSession();

		// Reactively sync any updates to its independent storage key
		effect(() => {
			const currentConfig = this._datosConfiguracionTransversal();
			if (currentConfig) {
				sessionStorage.setItem(TRANSVERSAL_STORAGE_KEY, JSON.stringify(currentConfig));
			} else {
				sessionStorage.removeItem(TRANSVERSAL_STORAGE_KEY);
			}
		});
	}

	public setDatosConfiguracionTransversal(configuracion: DatosConfiguracionTransversal | null): void {
		this._datosConfiguracionTransversal.set(configuracion);
	}

	public clear(): void {
		this.setDatosConfiguracionTransversal(null);
	}

	public inicializarConfiguracionGlobal(params: ConfiguracionInicialParams): void {
		const {
			lineaNegocio,
			codigoMediador,
			combinacionComercial,
			precotizado
		} = params;

		forkJoin({
			campos: this.configuracionApi.datosConfiguracionCampos(
				lineaNegocio,
				codigoMediador,
				combinacionComercial,
				precotizado
			),
			productos: this.configuracionApi.datosConfiguracionProductos(
				lineaNegocio,
				codigoMediador
			),
			proceso: this.configuracionApi.iniciarProceso(
				codigoMediador
			)
		})
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: (configuracion) => {
					const transversalPayload: DatosConfiguracionTransversal = {
						campos: configuracion.campos,
						productos: configuracion.productos,
						identificadorEmision: configuracion.proceso.identificador.toString()
					};
					this.setDatosConfiguracionTransversal(transversalPayload);
				},
				error: (err) => console.error('Decoupled application bootstrapping sequence failed:', err)
			});
	}

	private loadFromSession(): void {
		const saved = sessionStorage.getItem(TRANSVERSAL_STORAGE_KEY);
		if (!saved) return;
		try {
			const parsed = JSON.parse(saved) as DatosConfiguracionTransversal;
			this._datosConfiguracionTransversal.set(parsed);
		} catch (e) {
			console.error('Failed parsing isolated transversal state from cache:', e);
		}
	}
}
