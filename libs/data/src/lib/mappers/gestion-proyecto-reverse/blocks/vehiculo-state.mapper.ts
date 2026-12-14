import { parseToIso, ACCESORIO_MANUAL_CATEGORIA, VehiculoStateData } from '@mnv-autos/shared';
import { VehiculoRecuperadoDto } from '../../../dtos/proyecto-recuperado.dto';



export function mapToVehiculoState(vehiculosDto: VehiculoRecuperadoDto | undefined): VehiculoStateData {
	const accesorios = vehiculosDto?.accesorios || [];
	const esManual = accesorios.some((acc) => acc.tipoAccesorio === ACCESORIO_MANUAL_CATEGORIA);
	const tieneAccesorios = accesorios.length > 0;

	return {
		matricula: vehiculosDto?.matricula || null,
		bastidor: vehiculosDto?.bastidor || null,
		fechaPrimeraMatriculacion: vehiculosDto?.fechaMatriculacion
			? (parseToIso(vehiculosDto.fechaMatriculacion) ?? null)
			: null,
		tieneRemolque: !!vehiculosDto?.remolque,
		tipoUso: vehiculosDto?.codigoUso || null,

		versionSeleccionada: vehiculosDto?.codigoBase7
			? {
					id: vehiculosDto.codigoBase7,
					nombre: '',
					combustible: '',
					cilindradaCc: '',
					potenciaCv: '',
					numeroPuertas: '',
					numeroPlazas: '',
					anioLanzamiento: '',
					tipoVehiculo: '',
					codigoActividad: ''
				}
			: null,

		carroceriaSeleccionada: vehiculosDto?.carrozado
			? {
					//PENDIENTE SABER SI ESTO ES LA DESCRIPCION O EL CODIGO
					codigo: vehiculosDto.carrozado,
					descripcion: vehiculosDto.carrozado
				}
			: null,

		accesoriosSeleccionados: accesorios.map((acc) => ({
			id: Number(acc.idAccesorio || 0),
			idModeloVehiculo: 0,
			codigo: '',
			anyo: '',
			mes: 0,
			precio: acc.importe || 0,
			descripcion: acc.descripcion || '',
			categoria: acc.tipoAccesorio || ''
		})),

		tipoFlujo: vehiculosDto?.bastidor ? 'BASTIDOR' : 'MATRICULA',
		tipoDeclaracionAccesorios: tieneAccesorios ? 'SI' : 'SOLO_SERIE',
		usoOtrosSelected: null,
		versionesDisponibles: [],
		importeManualAccesorios: null,
		pestanaAccesoriosActiva: esManual ? 'IMPORTE' : undefined,
		marcaSeleccionada: null,
		modeloSeleccionado: null
	};
}
