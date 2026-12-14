import { GestionProyectoRequestDto } from "./gestion-proyecto-request.dto";

export type ApiCotizacionRequest = GestionProyectoRequestDto;

export interface ApiCotizacionResponse {
    datosCotizacion: {
        idCotizacion: string;
        codigoCombinacion: string;
        descripcionCombinacion: string;
        codigoPeriodicidad: string;
        descripcionPerodicidad: string
    };
    escenarios: ApiCotizacionEscenarios[];
}

export interface ApiCotizacionEscenarios {
    codigo: string;
    descripcion: string;
    orden: string;
    derogacion: boolean;
    primaTotal: number;
    primerRecibo: number;
    restoRecibos: number;
    franquicia: number;
    agrupacion: {
        codigo: string;
        descripcion: string;
        orden: number;
        codigoRelacion: string
    };
    coberturasObligatorias: Array<{
        codigo: string;
        descripcion: string;
        codigoRelacion: string
    }>;
    coberturasOpcionales: Array<{
        codigo: string;
        descripcion: string;
        contratada: boolean;
        codigoRelacion: string;
        prima: number;
    }>;
}
