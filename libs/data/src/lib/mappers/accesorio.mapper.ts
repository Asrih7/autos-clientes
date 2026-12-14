import { ApiAccesorioResponse } from '../dtos/accesorio.dto';
import { Accesorio } from '@mnv-autos/shared';


export function mapToAccesoriosDomain(apiAccesorios: ApiAccesorioResponse[]): Accesorio[] {
	return apiAccesorios.map((accesorio) => ({
		id: accesorio.idAccesorio,
		anyo: accesorio.anyoAccesorio,
		categoria: accesorio.tipoAccesorio,
		descripcionTipoAccesorio: accesorio.descripcionTipoAccesorio,
		codigo: accesorio.codigoAccesorio,
		descripcion: accesorio.descripcionAccesorio,
		mes: accesorio.mesAccesorio,
		precio: accesorio.importeAccesorio,
		idModeloVehiculo: accesorio.idModeloVehiculo
	}));
}
