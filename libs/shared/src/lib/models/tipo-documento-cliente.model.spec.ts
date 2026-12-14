import { DOCUMENT_TYPES } from '../mocks/person-options.mock';
import { DOCUMENT_TYPE_CODE, DocumentType, parseDocumentType } from '../utils/document-number-validator';
import {
	TIPOS_DOCUMENTO_CLIENTE,
	esEmpresa,
	esTipoDocumentoCliente,
	requiereNacionalidad,
	toTipoDocumentoCliente
} from './tipo-documento-cliente.model';

describe('tipo-documento-cliente', () => {
	it('el desplegable ofrece exactamente los tipos de documento del cliente, en el mismo orden', () => {
		expect(DOCUMENT_TYPES.map((option) => option.value)).toEqual([...TIPOS_DOCUMENTO_CLIENTE]);
	});

	it('todo código del validador se traduce a un tipo de cliente válido', () => {
		for (const code of Object.values(DOCUMENT_TYPE_CODE)) {
			expect(esTipoDocumentoCliente(toTipoDocumentoCliente(code))).toBe(true);
		}
	});

	it('cada tipo de cliente tiene exactamente un código del validador', () => {
		const traducidos = Object.values(DOCUMENT_TYPE_CODE).map(toTipoDocumentoCliente);
		expect([...traducidos].sort()).toEqual([...TIPOS_DOCUMENTO_CLIENTE].sort());
	});

	it('traduce passport a PASAPORTE (y no a PASSPORT)', () => {
		expect(toTipoDocumentoCliente('passport')).toBe('PASAPORTE');
	});

	it('parseDocumentType reconoce todos los códigos y el alias pas', () => {
		for (const code of Object.values(DOCUMENT_TYPE_CODE) as DocumentType[]) {
			expect(parseDocumentType(code)).toBe(code);
			expect(parseDocumentType(code.toUpperCase())).toBe(code);
		}
		expect(parseDocumentType('pas')).toBe('passport');
		expect(parseDocumentType('PASSPORT-X')).toBeUndefined();
	});

	it('esTipoDocumentoCliente rechaza valores fuera de la lista', () => {
		expect(esTipoDocumentoCliente('PASSPORT')).toBe(false);
		expect(esTipoDocumentoCliente('cif')).toBe(false);
		expect(esTipoDocumentoCliente(undefined)).toBe(false);
		expect(esTipoDocumentoCliente('PASAPORTE')).toBe(true);
	});

	it('esEmpresa acepta CIF en cliente y en validador, e ignora nulos', () => {
		expect(esEmpresa('CIF')).toBe(true);
		expect(esEmpresa('cif')).toBe(true);
		expect(esEmpresa('NIF')).toBe(false);
		expect(esEmpresa(null)).toBe(false);
		expect(esEmpresa(undefined)).toBe(false);
	});

	it('requiereNacionalidad solo para NIE y PASAPORTE', () => {
		expect(TIPOS_DOCUMENTO_CLIENTE.filter((tipo) => requiereNacionalidad(tipo))).toEqual(['NIE', 'PASAPORTE']);
		expect(requiereNacionalidad(null)).toBe(false);
	});
});
