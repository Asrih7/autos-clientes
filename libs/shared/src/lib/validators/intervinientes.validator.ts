import { DocumentType, validateSearchDocument } from "../utils/document-number-validator";
import { esEmpresa } from "../models/tipo-documento-cliente.model";
import { Person, PersonRole } from "../models/intervinientes.model";

export type PersonField =
    | 'numeroDocumento'
    | 'pais'
    | 'fechaNacimiento'
    | 'tipoCarnet'
    | 'fechaObtencionCarnet';

export type ValidationError = 'required' | 'invalid';

interface PersonValidationResult {
    readonly valid: boolean;
    readonly documentType: DocumentType | null;
    readonly errors: Partial<
        Record<PersonField, ValidationError>
    >;
}

export function requiresCarnet(role: PersonRole, tomadorEsConductorHabitual: boolean): boolean {
    return role === 'conductor' || (role === 'tomador' && tomadorEsConductorHabitual);
}

export function validatePerson(
    person: Person,
    role: PersonRole,
    tomadorEsConductorHabitual = false,
): PersonValidationResult {
    const errors: PersonValidationResult['errors'] = {};

    const numeroDocumento = person.numeroDocumento.trim();
    const documentValidation = numeroDocumento
        ? validateSearchDocument(numeroDocumento)
        : null;

    if (!numeroDocumento) {
        errors.numeroDocumento = 'required';
    } else if (!documentValidation) {
        errors.numeroDocumento = 'invalid';
    } else if (
        role === 'conductor' &&
        esEmpresa(documentValidation.documentType)
    ) {
        errors.numeroDocumento = 'invalid';
    }

    const documentType =
        errors.numeroDocumento === undefined
            ? documentValidation?.documentType ?? null
            : null;

    const isCif = esEmpresa(documentType);
    if (!isCif && !person.pais) {
        errors.pais = 'required';
    }

    // TODO: FALTAN VALIDACIONES DE FECHAS 
    
    if (!isCif && !person.fechaNacimiento) {
        errors.fechaNacimiento = 'required';
    }

    if (!isCif && requiresCarnet(role, tomadorEsConductorHabitual)) {
        if (!person.tipoCarnet) {
            errors.tipoCarnet = 'required';
        }

        if (!person.fechaObtencionCarnet) {
            errors.fechaObtencionCarnet = 'required';
        }
    }

    return {
        valid: Object.keys(errors).length === 0,
        documentType,
        errors,
    };
}
