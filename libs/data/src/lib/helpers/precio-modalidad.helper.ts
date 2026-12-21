import { ContratacionSlice } from '../models/insurance-state.model';
import { Modalidad } from '../models/modalidades.model';

/** Importe mostrado al cliente: total anual o primer recibo en pago fraccionado. */
export function getPrecioMostradoModalidad(
	modalidad: Modalidad | null | undefined,
	contratacion: Pick<ContratacionSlice, 'periodicidadPago' | 'cotizacion' | 'importeModalidadSeleccionada'>
): number {
	if (!modalidad) return 0;
	if (contratacion.importeModalidadSeleccionada !== undefined) {
		return contratacion.importeModalidadSeleccionada;
	}

	const periodicidad = `${
		contratacion.periodicidadPago ?? contratacion.cotizacion?.datosCotizacion.codigoPeriodicidad ?? ''
	} ${contratacion.cotizacion?.datosCotizacion.descripcionPerodicidad ?? ''}`
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toUpperCase();

	return periodicidad.includes('ANUA') ? modalidad.primaTotal : modalidad.primerRecibo;
}
