import { ContratarRequestDto } from '../dtos/gestion-proyecto-request.dto';
import { AutoInsuranceState } from '../models/insurance-state.model';
import { mapToGestionProyectoRequestBase } from './gestion-proyecto-engine/request-base.engine';

/** Construye la entrada de emisión completa a partir del estado persistido del wizard. */
export function mapToContratarRequest(data: AutoInsuranceState): ContratarRequestDto {
	const metodoPago = data.contratacion.metodoPago ?? 'BANC';

	return {
		...mapToGestionProyectoRequestBase(data),
		pago: {
			codigoMedioPago: metodoPago,
			numeroCuenta: metodoPago === 'BANC' ? data.contratacion.iban ?? '' : ''
		},
		// El contrato del servicio exige beneficiarios, pero este flujo todavía no los captura.
		beneficiarios: []
	};
}
