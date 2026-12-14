export type ProductoProyecto = 'auto' | 'moto';

export type EstadoProyecto =
	| 'simulacion'
	| 'incompleto'
	| 'guardado'
	| 'completo'
	| 'derogacion_solicitada'
	| 'derogacion_aceptada'
	| 'derogacion_rechazada';

export interface ProyectoGuardado {
	readonly numero: string;
	readonly producto: ProductoProyecto;
	readonly documento: string;
	readonly nombre: string;
	readonly estado: EstadoProyecto;
	readonly prima: number | null;
	readonly fecha: string;
}