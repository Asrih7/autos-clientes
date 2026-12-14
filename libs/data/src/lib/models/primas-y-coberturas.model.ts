import { DropdownOption } from "@mnv-autos/shared";

export interface PrimasStateData {
    escenarioSeleccionado: string;
    datosModalidad: {
        descripcion: string;
        primaTotal: number;
        derogacion: boolean;
        coberturasObligatorias: {
            codigo: string;
            descripcion: string;
        }[];
    };
    coberturasOpcionales: {
        codigo: string;
        descripcion: string;
    }[];
    datosGarantiaAutos: {
        capitalInvalidez: string;
        capitalFallecimiento: string;
        numeroPlazasAseguradas: string;
    };
    fraccionamiento: DropdownOption;
    viewSelected: ViewSelectedType | null;
}

export type ViewSelectedType = 'GUARDAR_PROYECTO' | 'RESUMEN' | 'DEROGACIONES';

export interface ApiGarantiaOcupantesHeaders {
    lineaNegocio: string;
    combinacionComercial: string;
    codigoMediador: string;
    tipoVehiculo: string;
    codigoCompania: string;
}

export const COMPARATIVA_TAB_VALUE = 'COMPARATIVA';