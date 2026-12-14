import type { GestionProyectoResponseDto } from '../dtos/gestion-proyecto-response.dto';

/** Datos de presentación que se rellenarán desde el contrato final de contratación. */
export interface PolizaContratada {
	nombreProducto: string;
	numeroPoliza: string;
	cliente: string;
	segmentacion: string;
	estado: string;
	estadoActivo: boolean;
	inicioCobertura: string;
	finCobertura: string;
	primaAnual: number;
	moneda: string;
	documentoPdfUrl?: string;
}

export function esPolizaContratada(value: unknown): value is PolizaContratada {
	if (typeof value !== 'object' || value === null) return false;
	const datos = value as Record<string, unknown>;
	const camposTexto = [
		'nombreProducto',
		'numeroPoliza',
		'cliente',
		'segmentacion',
		'estado',
		'inicioCobertura',
		'finCobertura',
		'moneda'
	];
	return (
		camposTexto.every((campo) => typeof datos[campo] === 'string' && !!(datos[campo] as string).trim()) &&
		typeof datos['estadoActivo'] === 'boolean' &&
		typeof datos['primaAnual'] === 'number' &&
		Number.isFinite(datos['primaAnual']) &&
		(datos['documentoPdfUrl'] === undefined || typeof datos['documentoPdfUrl'] === 'string')
	);
}

export type ConfirmacionContratacion =
	| {
			tipo: 'pendiente';
			respuesta: GestionProyectoResponseDto;
			recibirDomicilio: boolean;
	  }
	| {
			tipo: 'contratada';
			poliza: PolizaContratada;
			recibirDomicilio: boolean;
	  };
