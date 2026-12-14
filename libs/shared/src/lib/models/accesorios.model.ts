export interface Accesorio {
	id: number;
	idModeloVehiculo: number;
	codigo: string;
	anyo: string;
	mes: number;
	precio: number;
	descripcion: string;
	categoria: string;
	descripcionTipoAccesorio?: string;
}

export const ACCESORIO_MANUAL_ID = 0;
export const ACCESORIO_MANUAL_CATEGORIA = 'IMPORTE_MANUAL';

export const createAccesorioManual = (importe: number, idModeloVehiculo = 0): Accesorio => ({
	id: ACCESORIO_MANUAL_ID,
	idModeloVehiculo,
	codigo: '',
	anyo: '',
	mes: 0,
	precio: importe,
	descripcion: 'IMPORTE MANUAL',
	categoria: ACCESORIO_MANUAL_CATEGORIA
});

export const isAccesorioManual = (acc: Pick<Accesorio, 'categoria'>): boolean =>
	acc.categoria === ACCESORIO_MANUAL_CATEGORIA;
