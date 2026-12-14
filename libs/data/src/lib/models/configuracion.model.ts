export interface configuracionProductosApiResponse {
  urlAyuda: string;
  segmento: SegmentoDto[];
  productoTecnico: ProductoTecnicoDto[];
}

export interface SegmentoDto {
  codigo: string;
  descripcion: string;
  orden: number;
  ocultar: boolean;
}

export interface ProductoTecnicoDto {
  codigo: string;
  descripcion: string;
  combinacionComercial: CombinacionComercialDto[];
}

export interface CombinacionComercialDto {
  productoTecnico: string;
  codigo: string;
  descripcion: string;
  permitePrecotizados: boolean;
}



export interface ValorPosibleCampoDto {
  clave: string;
  valor: string;
}

export interface DatosConfiguracionTransversal {
  campos: ConfiguracionCamposApiResponse[];
  productos: configuracionProductosApiResponse;
  identificadorEmision: string;
}



export interface ConfiguracionCamposApiResponse {
  idCampo: string;
  descripcion: string;
  editable: boolean;
  obligatorio: boolean;
  valorPorDefecto: string;
  visible: boolean;
  valoresPosibles?: ValorPosibleCampoDto[];
}

export interface IniciarProcesoResponse {
  identificador: number;
  tarea: string;
}

export const CAMPOS_KEYS = {
  CAPITALI: 'CAPITALI',
  CICLOREN: 'CICLOREN',
  PERCOBRO: 'PERCOBRO',
  TIPOLICE: 'TIPOLICE',
  NUMMAXCON: 'NUMMAXCON',
  NUMPLAZA: 'NUMPLAZA',
  NUMMINCON: 'NUMMINCON',
  CAPITALF: 'CAPITALF',
  // Confirmar este idCampo con backend cuando publique la entrada del catálogo BDI.
  NACIONALIDAD: 'NACIONALIDAD'
} as const;
