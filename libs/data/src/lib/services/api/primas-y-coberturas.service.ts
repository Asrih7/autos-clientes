import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { BaseApiService } from "../base-api.service";
import { ApiCotizacionRequest, ApiCotizacionResponse } from "../../dtos/cotizacion.dto";
import { ApiGarantiaOcupantesHeaders } from "../../models/primas-y-coberturas.model";
import { ApiGarantiaOcupantesResponse } from "../../dtos/garantia-ocupantes.dto";
import { mapGarantiaOcupantesHeaders } from "../../mappers/primas-y-coberturas.mapper";

@Injectable({
    providedIn: 'root'
})
export class PrimasYCoberturasService extends BaseApiService {

    cotizar(body: ApiCotizacionRequest): Observable<ApiCotizacionResponse> {
        return this.invocarAutos<ApiCotizacionResponse>('POST', '/emision/cotizar', { body });
    }

    obtenerGarantiaOcupantes(headerParams: ApiGarantiaOcupantesHeaders): Observable<ApiGarantiaOcupantesResponse> {
        const headers = mapGarantiaOcupantesHeaders(headerParams);
        return this.invocarAutos<ApiGarantiaOcupantesResponse>('GET', '/configuracion/garantia-ocupantes', { headers });
    }

}