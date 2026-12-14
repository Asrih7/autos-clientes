import { ApiVehiculoResponse } from '../dtos/busqueda-vehiculo.dto';
import { BusquedaVehiculo } from '../models/busqueda-vehiculo.model';
import { VersionVehiculo } from '@mnv-autos/shared';


export function mapVersionsToCarVersions(data: ApiVehiculoResponse | BusquedaVehiculo): VersionVehiculo[] {
	return data.versiones.map((item) => ({
		id: item.version.id,
		nombre: item.version.nombre,
		cilindradaCc: item.motorizacion.cilindradaCc,
		potenciaCv: item.motorizacion.potenciaCv,
		numeroPuertas: item.caracteristicas.numeroPuertas,
		numeroPlazas: item.caracteristicas.numeroPlazas,
		anioLanzamiento: String(item.comercial.anioLanzamiento),
		combustible: item.motorizacion.combustible,
		tipoVehiculo: item.clasificacion.tipoVehiculo,
		codigoActividad: data.codigoActividad
	}));
}
