import { Injectable } from "@angular/core";
import { Observable } from "rxjs";
import { BaseApiService } from "../base-api.service";
import {
    ApiAniosAseguradoResponse,
    ApiAseguradorasResponse,
    ApiNumeroSiniestrosResponse
} from "../../dtos/seguro-anterior.dto";
import { AUTOS_API_ENDPOINTS } from './api-endpoints';

@Injectable({
    providedIn: 'root'
})
export class ConductoresService extends BaseApiService {

    obtenerAseguradoras(): Observable<ApiAseguradorasResponse[]> {
        return this.invocarAutos<ApiAseguradorasResponse[]>('GET', AUTOS_API_ENDPOINTS.catalogo.aseguradoras);
    }

    obtenerAniosAsegurado(): Observable<ApiAniosAseguradoResponse[]> {
        return this.invocarAutos<ApiAniosAseguradoResponse[]>('GET', AUTOS_API_ENDPOINTS.catalogo.aniosCompaniaAnterior);
    }

    obtenerNumeroSiniestros(): Observable<ApiNumeroSiniestrosResponse[]> {
        return this.invocarAutos<ApiNumeroSiniestrosResponse[]>('GET', AUTOS_API_ENDPOINTS.catalogo.numeroSiniestros);
    }

}
