export interface ApiGarantiaOcupantesResponse {
    numeroPlazasAseguradas: ApiGarantiaOcupantesListItem[]
    capitalesFallecimiento: ApiGarantiaOcupantesListItem[]
    capitalesInvalidez: ApiGarantiaOcupantesListItem[]
}

export interface ApiGarantiaOcupantesListItem {
    valor: string;
    orden: string;
} 