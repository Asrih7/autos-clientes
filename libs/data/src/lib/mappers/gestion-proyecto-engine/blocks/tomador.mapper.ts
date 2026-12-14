import {
	Direccion,
	esEmpresa,
	isoToEs,
	NACIONALIDAD_POR_DEFECTO,
	Person,
	toTipoDocumentoCliente
} from '@mnv-autos/shared';
import { PersonaContratacion, TomadorContratacion } from '../../../dtos/gestion-proyecto-request.dto';
import { telefonoParaBackend } from '../../telefono.mapper';
import { ClienteStateData } from '../../../models/cliente-state.model';

export function mapTomadorBlock(cliente: ClienteStateData | null): TomadorContratacion {
	return {
		...mapClienteData(cliente?.tomador),
		fechNaci: isoToEs(cliente?.tomador.fechaNacimiento)
	};
}

export type DireccionContratacion = Pick<
	PersonaContratacion,
	'codigoTipoVia' | 'nombreCalle' | 'complemento' | 'codigoPostal' | 'localidad' | 'codigoProvincia'
>;

export function mapDireccion(direccion?: Direccion | null): DireccionContratacion {
	const postalCode = direccion?.codigoPostal || '';
	return {
		codigoTipoVia: direccion?.tipoVia || '',
		nombreCalle: direccion?.nombreVia || '',
		complemento: [direccion?.busquedaGoogle, direccion?.otros?.trim()].filter(Boolean).join(', '),
		codigoPostal: postalCode,
		localidad: direccion?.localidad || '',
		codigoProvincia: postalCode.slice(0, 2) || ''
	};
}

export function mapClienteData(tomador: Person | null | undefined): PersonaContratacion {
	const tipoIdentificador = tomador?.documento ? toTipoDocumentoCliente(tomador.documento) : '';

	return {
		tipoIdentificador,
		identificador: tomador?.numeroDocumento ?? '',
		nombre: getNombreOrRazonSocial(tomador),
		apellido1: tomador?.primerApellido ?? '',
		apellido2: tomador?.segundoApellido ?? '',
		sexo: '', // PENDIENTE tratamiento: el DTO no define un campo para él
		...mapDireccion(tomador?.direccion),
		pais: esEmpresa(tipoIdentificador) ? '' : tomador?.pais || NACIONALIDAD_POR_DEFECTO,
		email: tomador?.correoElectronico ?? '',
		telefonoMovil: telefonoParaBackend(tomador?.telefono)
	};
}

// Private helper function to handle conditional name mapping
function getNombreOrRazonSocial(tomador: Person | null | undefined): string {
	if (tomador?.documento === 'cif') {
		return tomador.razonSocial ?? '';
	}
	return tomador?.nombre ?? '';
}
