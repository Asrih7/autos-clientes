import {
	GestionProyectoRequestDto,
	DerogacionRequestDto,
	ContratarRequestDto
} from '../../dtos/gestion-proyecto-request.dto';
import { ClienteStateData } from '../../models/cliente-state.model';
import { DatosConfiguracionTransversal } from '../../models/configuracion.model';

import { ConductoresStateData } from '../../store/conductores.store';
import { PrimasStateData } from '../../models/primas-y-coberturas.model';
import { GuardarProyectoStateData } from '../../models/produccion.model';
import { Escenario } from '../../models/cotizacion.model';
import { mapToGestionProyectoRequestBase } from './request-base.engine';
import { VehiculoStateData } from '@mnv-autos/shared';

export const TEMP_MOCKS = {
	lineaNegocio: 'AU02',
	codigoCompania: '0001',
	codigoMediador: '323232',
	combinacionComercial: 'A1C001',
	periodicidadPago: 'ANUA',
	productoTecnico: 'A1C',
	cicloRenovacion: 'ANUALREN',
	codigoUso: '110-1'
} as const;

export function mapToCotizarRequest(input: {
	cliente: ClienteStateData | null;
	vehiculo: VehiculoStateData | null;
	conductores: ConductoresStateData | null;
	coberturas: PrimasStateData | null;
	transversal: DatosConfiguracionTransversal | null;
	listadoEscenarios?: Escenario[];
	idioma?: string;
	precotizado?: boolean;
}): GestionProyectoRequestDto {
	return mapToGestionProyectoRequestBase(
		input.cliente,
		input.vehiculo,
		input.conductores,
		input.coberturas,
		input.transversal,
		input.idioma,
		input.listadoEscenarios,
		input.precotizado
	);
}

export function mapToGuardarProyectoRequest(input: {
	cliente: ClienteStateData | null;
	vehiculo: VehiculoStateData | null;
	conductores: ConductoresStateData | null;
	coberturas: PrimasStateData | null;
	transversal: DatosConfiguracionTransversal | null;
	produccion: GuardarProyectoStateData | null;
}): GestionProyectoRequestDto {
	return mapToGestionProyectoRequestBase(
		input.cliente,
		input.vehiculo,
		input.conductores,
		input.coberturas,
		input.transversal,
		input.produccion?.comunicaciones?.idioma,
		undefined,
		false
	);
}

export function mapToContratarRequest(input: {
	cliente: ClienteStateData | null;
	vehiculo: VehiculoStateData | null;
	conductores: ConductoresStateData | null;
	coberturas: PrimasStateData | null;
	transversal: DatosConfiguracionTransversal | null;
	formValue: { metodoPago: string; iban: string; idioma?: string };
}): ContratarRequestDto {
	const baseRequest = mapToGestionProyectoRequestBase(
		input.cliente,
		input.vehiculo,
		input.conductores,
		input.coberturas,
		input.transversal,
		input.formValue.idioma,
		undefined,
		false
	);

	return {
		...baseRequest,
		pago: {
			codigoMedioPago: input.formValue.metodoPago,
			numeroCuenta: input.formValue.metodoPago === 'DOMICILIACION' ? input.formValue.iban : ''
		}
	};
}

export function mapToDerogacionRequest(input: {
	cliente: ClienteStateData | null;
	vehiculo: VehiculoStateData | null;
	conductores: ConductoresStateData | null;
	coberturas: PrimasStateData | null;
	transversal: DatosConfiguracionTransversal | null;
	argumentacionComercial: string;
	idioma?: string;
}): DerogacionRequestDto {
	const baseRequest = mapToGestionProyectoRequestBase(
		input.cliente,
		input.vehiculo,
		input.conductores,
		input.coberturas,
		input.transversal,
		input.idioma,
		undefined,
		false
	);

	return {
		...baseRequest,
		derogacion: {
			argumentacionComercial: input.argumentacionComercial
		}
	};
}

export function findDefaultValue(transversal: DatosConfiguracionTransversal | null, idCampo: string): string {
	return transversal?.campos?.find((c) => c.idCampo === idCampo)?.valorPorDefecto ?? '';
}
