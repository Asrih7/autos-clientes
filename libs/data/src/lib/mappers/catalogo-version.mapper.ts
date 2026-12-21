import { ApiCatalogoVersionDto } from '../dtos/catalogo-version.dto';
import { VehiculoSlice } from '../models/insurance-state.model';

/** Convierte una versión Base7 en los valores que consumen las pantallas manuales. */
export type VehiculoManualRecuperado = Pick<
	VehiculoSlice,
	'marcaSeleccionada' | 'modeloSeleccionado' | 'detalles' | 'versionSeleccionada' | 'versionId' | 'anioInicioFabricacionVersion'
>;

export function mapCatalogoVersionToVehiculo(dto: ApiCatalogoVersionDto): VehiculoManualRecuperado {
	const versionId = String(dto.idExterno);
	const anioLanzamiento = extraerAnio(dto.fechaLanzamiento);

	return {
		marcaSeleccionada: { id: String(dto.idMarca), nombre: dto.marca, orden: 0, logoUrl: '' },
		// El catálogo de versiones espera el identificador compuesto modelo-marca.
		modeloSeleccionado: { id: String(dto.idModeloMarca), nombre: dto.modelo },
		detalles: {
			combustible: normalizarCombustible(dto.combustible),
			numeroPuertas: String(dto.numeroPuertas),
			numeroPlazas: String(dto.numeroPlazas)
		},
		versionSeleccionada: {
			marca: { id: String(dto.idMarca), nombre: dto.marca },
			modelo: { id: String(dto.idModeloMarca), nombre: dto.modelo },
			version: { id: versionId, nombre: dto.version },
			cilindradaCc: Number(dto.cilindradaCc),
			potenciaCv: Number(dto.potenciaCv),
			numeroPuertas: String(dto.numeroPuertas),
			anioLanzamiento
		},
		versionId,
		anioInicioFabricacionVersion: anioLanzamiento
	};
}

function normalizarCombustible(combustible: string): 'D' | 'G' | 'O' {
	const valor = combustible.trim().toUpperCase();
	if (valor === 'D' || valor.startsWith('DIESEL')) return 'D';
	if (valor === 'G' || valor.startsWith('GASOLINA')) return 'G';
	return 'O';
}

function extraerAnio(fecha?: string): string {
	if (!fecha) return '';
	return fecha.length === 6 ? fecha.slice(2) : fecha.slice(-4);
}
