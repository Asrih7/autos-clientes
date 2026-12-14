import type { DocumentType } from '../utils/document-number-validator';

/** Fuente única de los tipos de documento admitidos para el cliente (orden del desplegable). */
export const TIPOS_DOCUMENTO_CLIENTE = ['NIF', 'CIF', 'NIE', 'DNI', 'PASAPORTE', 'NRT'] as const;

export type TipoDocumentoCliente = (typeof TIPOS_DOCUMENTO_CLIENTE)[number];

export const esTipoDocumentoCliente = (value: unknown): value is TipoDocumentoCliente =>
	(TIPOS_DOCUMENTO_CLIENTE as readonly unknown[]).includes(value);

/** Valores por defecto del cliente cuando aún no se ha buscado ni informado nada. */
export const TIPO_DOCUMENTO_POR_DEFECTO: TipoDocumentoCliente = 'DNI';
export const NACIONALIDAD_POR_DEFECTO = 'ES';

/** `Record` exhaustivo: si se añade un `DocumentType`, el compilador obliga a mapearlo aquí. */
const TIPO_CLIENTE_POR_CODIGO: Record<DocumentType, TipoDocumentoCliente> = {
	dni: 'DNI',
	nif: 'NIF',
	cif: 'CIF',
	nie: 'NIE',
	nrt: 'NRT',
	passport: 'PASAPORTE'
};

/** Convierte el código del validador (`'passport'`) al tipo del cliente (`'PASAPORTE'`). */
export const toTipoDocumentoCliente = (code: DocumentType): TipoDocumentoCliente => TIPO_CLIENTE_POR_CODIGO[code];

const CODIGO_POR_TIPO_CLIENTE = Object.fromEntries(
	Object.entries(TIPO_CLIENTE_POR_CODIGO).map(([codigo, tipo]) => [tipo, codigo])
) as Record<TipoDocumentoCliente, DocumentType>;

/** Inversa de `toTipoDocumentoCliente`: `'PASAPORTE'` → `'passport'`. */
export const toDocumentType = (tipo: TipoDocumentoCliente): DocumentType => CODIGO_POR_TIPO_CLIENTE[tipo];

/**
 * El documento identifica a una persona jurídica (CIF). Acepta ambas representaciones
 * (`'CIF'` del cliente y `'cif'` del validador) para no depender de mayúsculas.
 */
export const esEmpresa = (tipo: string | null | undefined): boolean => tipo?.toUpperCase() === 'CIF';

/** El tipo de documento obliga a informar la nacionalidad (NIE y pasaporte). */
export const requiereNacionalidad = (tipo: string | null | undefined): boolean => {
	const codigo = tipo?.toUpperCase();
	return codigo === 'NIE' || codigo === 'PASAPORTE' || codigo === 'PASSPORT';
};
