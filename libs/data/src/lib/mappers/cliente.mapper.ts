import { BuscarDatosClienteResponse, ClienteDto } from '../dtos/cliente.dto';
import { DomainClienteData } from '../models/cliente.model';

/**
 * Transforms date string from API (DD/MM/YYYY or D/M/YYYY) into a strictly formatted
 * ISO 8601 date string (YYYY-MM-DD) with required zero-padding for <bal-date>.
 */
function transformarFechaParaBaloise(fechaRaw: string | null | undefined): string {
	if (!fechaRaw || typeof fechaRaw !== 'string') return '';

	const cleanDate = fechaRaw.trim();

	// Handles matching strings split by slashes (e.g., "04/10/1984" or "4/10/1984")
	if (cleanDate.includes('/')) {
		const partes = cleanDate.split('/');
		if (partes.length === 3) {
			const dia = partes[0].padStart(2, '0');
			const mes = partes[1].padStart(2, '0');
			const ano = partes[2];
			return `${ano}-${mes}-${dia}`;
		}
	}

	// Handles matching strings split by dots (e.g., "04.10.1984" or "4.10.1984")
	if (cleanDate.includes('.')) {
		const partes = cleanDate.split('.');
		if (partes.length === 3) {
			const dia = partes[0].padStart(2, '0');
			const mes = partes[1].padStart(2, '0');
			const ano = partes[2];
			return `${ano}-${mes}-${dia}`;
		}
	}

	return cleanDate; // If it's already YYYY-MM-DD compliance layout format, return as-is
}

/**
 * Parses full street addresses out of segmented DTO fields
 */
function construirTextoDireccion(dom: ClienteDto['domicilio']): string {
	if (!dom) return '';
	const partes: string[] = [];
	if (dom.tipoVia || dom.via) {
		partes.push(`${dom.tipoVia || ''} ${dom.via || ''}`.trim());
	}
	if (dom.num) partes.push(`Nº ${dom.num}`);
	return partes.filter(Boolean).join(', ');
}

/**
 * Transforms backend client responses into single clean domain objects
 */
export function mapClienteDtoToDomain(response: BuscarDatosClienteResponse): DomainClienteData | null {
	const rawCliente = response?.clientes?.[0];

	if (!rawCliente) {
		const rawProspecto = response?.prospectoClientes?.[0];
		if (!rawProspecto) return null;

		return {
			id: String(rawProspecto.intervId),
			numeroDocumento: rawProspecto.documento || '',
			nombre: rawProspecto.nombre || '',
			primerApellido: rawProspecto.apell1 || '',
			segundoApellido: rawProspecto.apell2 || '',
			razonSocial: rawProspecto.razonSocial || '',
			fechaNacimiento: transformarFechaParaBaloise(rawProspecto.fecNac),
			direccion: {
				busquedaGoogle: '',
				codigoPostal: '',
				provincia: '',
				localidad: '',
				tipoVia: '',
				nombreVia: '',
				numero: '',
				otros: ''
			}
		};
	}

	const dom = rawCliente.domicilio;

	return {
		id: String(rawCliente.clienId),
		numeroDocumento: rawCliente.documento || '',
		nombre: rawCliente.nombre || '',
		primerApellido: rawCliente.apell1 || '',
		segundoApellido: rawCliente.apell2 || '',
		razonSocial: rawCliente.razonSocial || '',
		fechaNacimiento: transformarFechaParaBaloise(rawCliente.fecNac),
		direccion: {
			busquedaGoogle: construirTextoDireccion(dom),
			codigoPostal: dom?.codPostal || '',
			provincia: dom?.provincia || '',
			localidad: dom?.poblacion || '',
			tipoVia: dom?.tipoVia || '',
			nombreVia: dom?.via || '',
			numero: dom?.num || '',
			otros: dom?.restoDom || ''
		}
	};
}
