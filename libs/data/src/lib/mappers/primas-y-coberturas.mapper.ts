import { DropdownOption, VehiculoStateData } from "@mnv-autos/shared";
import { ConfiguracionCamposApiResponse, DatosConfiguracionTransversal, ValorPosibleCampoDto } from "../models/configuracion.model";
import { ApiGarantiaOcupantesHeaders } from "../models/primas-y-coberturas.model";
import { ApiGarantiaOcupantesListItem } from "../dtos/garantia-ocupantes.dto";

import { TEMP_MOCKS } from '../mappers/gestion-proyecto-engine/gestion-proyecto.mapper';

export function mapCampoValoresPosibles(campo: ConfiguracionCamposApiResponse | undefined): DropdownOption[] {
    if (campo?.valoresPosibles) {
        return campo.valoresPosibles.map((p: ValorPosibleCampoDto) => ({
            label: p.valor,
            value: p.clave
        }))
    } else {
        return [];
    }
}

export function mapGarantiaOcupantesHeaders(params: ApiGarantiaOcupantesHeaders): Record<string, string> {
    const headers: Record<string, string> = {};
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
            headers[key] = value.toString();
        }
    }
    return headers;
}

export function mapGarantiaOcupantesResponse(list: ApiGarantiaOcupantesListItem[] | undefined): DropdownOption[] {
    if (list) {
        return list.map((p: ApiGarantiaOcupantesListItem) => ({
            label: p.valor,
            value: p.valor
        }))
    } else {
        return [];
    }
}

export function mapGarantiaOcupantesRequest(config: DatosConfiguracionTransversal | null, vehiculo: VehiculoStateData): ApiGarantiaOcupantesHeaders {
    return {
        lineaNegocio: TEMP_MOCKS.lineaNegocio,
        combinacionComercial: config?.productos?.productoTecnico[0]?.combinacionComercial[0]?.codigo ?? TEMP_MOCKS.combinacionComercial,
        codigoMediador: TEMP_MOCKS.codigoMediador,
        tipoVehiculo: vehiculo.versionSeleccionada?.tipoVehiculo ?? '',
        codigoCompania: TEMP_MOCKS.codigoCompania,
    }
}