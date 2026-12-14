import { Injectable, signal } from '@angular/core';
import type { GestionProyectoResponseDto } from '../dtos/gestion-proyecto-response.dto';
import type { ConfirmacionContratacion } from '../models/confirmacion-contratacion.model';
import { esPolizaContratada } from '../models/confirmacion-contratacion.model';

@Injectable({ providedIn: 'root' })
export class ConfirmacionContratacionStore {
	private readonly _resultado = signal<ConfirmacionContratacion | null>(null);
	public readonly resultado = this._resultado.asReadonly();

	public guardarRespuesta(respuesta: GestionProyectoResponseDto, recibirDomicilio: boolean, poliza?: unknown): void {
		// El contrato actual solo contiene cotización; el adaptador de la respuesta final podrá aportar la póliza.
		this._resultado.set(
			esPolizaContratada(poliza)
				? { tipo: 'contratada', poliza, recibirDomicilio }
				: { tipo: 'pendiente', respuesta, recibirDomicilio }
		);
	}

	public limpiar(): void {
		this._resultado.set(null);
	}
}
