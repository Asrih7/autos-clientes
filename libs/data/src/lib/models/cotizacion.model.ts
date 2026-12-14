import { ApiCotizacionEscenarios } from "../dtos/cotizacion.dto";

export interface GrupoEscenarios {
    codigo: string;
    descripcion: string;
    orden: number;
    escenarios: Escenario[];
}

export type Escenario = ApiCotizacionEscenarios;