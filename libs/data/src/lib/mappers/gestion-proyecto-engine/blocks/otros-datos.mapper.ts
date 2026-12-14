import { OtrosDatosContratacion } from '../../../dtos/gestion-proyecto-request.dto';

export function mapOtrosDatosBlock(
	idiomaOverride: string | undefined,
	precotizado: boolean
): OtrosDatosContratacion {
	return {
		idioma: idiomaOverride || 'ES',
		firmaElectronica: true,
		nombrePresupuesto: '', // PENDIENTE
		preCotizado: precotizado
	};
}
