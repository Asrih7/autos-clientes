import { inject, Injectable } from '@angular/core';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { DATOS_PERSONA_VACIOS, DatosPersona } from '@mnv-autos-clientes/shared';
import {
	ProyectoRecuperadoConductorDto,
	ProyectoRecuperadoDto,
	ProyectoRecuperadoEscenarioDto,
	ProyectoRecuperadoPropietarioDto,
	ProyectoRecuperadoTomadorDto
} from '../dtos/recuperar-proyecto.dto';
import { VehiculoManualRecuperado } from '../mappers/catalogo-version.mapper';
import { mapVersionsToCarVersions } from '../mappers/version.mapper';
import { AutoInsuranceState, INITIAL_INSURANCE_STATE } from '../models/insurance-state.model';
import { BusquedaVehiculo } from '../models/busqueda-vehiculo.model';
import { Modalidad } from '../models/modalidades.model';
import { BaseApiService } from './base-api.service';
import { CatalogoVersionService } from './catalogo-version.service';
import { P1BusquedaService } from './p1-busqueda.service';

@Injectable({ providedIn: 'root' })
export class RecuperarProyectoService extends BaseApiService {
	private readonly busquedaVehiculo = inject(P1BusquedaService);
	private readonly catalogoVersion = inject(CatalogoVersionService);

	recuperar(idCotizacion: number) {
		return this.invocarAutos<ProyectoRecuperadoDto>('GET', 'emision/cotizar', { params: { idCotizacion } }).pipe(
			switchMap((proyecto) => {
				if (!proyecto?.salidaPrecio) throw new Error('La respuesta no contiene la cotización guardada.');

				const matricula = normalizarTexto(proyecto.riesgoAutos?.vehiculos?.matricula);
				const codigoBase7 = obtenerCodigoBase7(proyecto.riesgoAutos?.vehiculos);
				console.info('Recuperacion de proyecto: identificador de version obtenido.', {
					matricula: Boolean(matricula),
					codigoBase7: proyecto.riesgoAutos?.vehiculos?.codigoBase7
				});

				if (codigoBase7) {
					const busqueda$ = matricula
						? this.busquedaVehiculo.consultarVehiculoPorMatricula(matricula).pipe(
								catchError((error: unknown) => {
									console.warn(`No se pudo recuperar la búsqueda por matrícula ${matricula}.`, error);
									return of(undefined);
								})
						  )
						: of(undefined);

					return forkJoin({
						vehiculoManual: this.catalogoVersion.obtenerPorVersionId(codigoBase7),
						busqueda: busqueda$
					}).pipe(map(({ vehiculoManual, busqueda }) => this.mapearEstado(proyecto, { busqueda, vehiculoManual })));
				}

				if (matricula) {
					console.warn('El proyecto recuperado con matrícula no contiene codigoBase7; se recuperará sólo la búsqueda del vehículo.');
					return this.busquedaVehiculo
						.consultarVehiculoPorMatricula(matricula)
						.pipe(map((busqueda) => this.mapearEstado(proyecto, { busqueda })));
				}

				// Sin matrícula ni código Base7 no existe una fuente para reconstruir el
				// vehículo manual; continuar dejaría P2-P7 vacías y sería engañoso.
				console.warn('El proyecto recuperado no contiene codigoBase7; no se puede solicitar la versión seleccionada.');
				return of(this.mapearEstado(proyecto, {}));
			})
		);
	}

	private mapearEstado(
		proyecto: ProyectoRecuperadoDto,
		datosVehiculo: { busqueda?: BusquedaVehiculo; vehiculoManual?: VehiculoManualRecuperado }
	): AutoInsuranceState {
		const riesgo = proyecto.riesgoAutos;
		const vehiculo = riesgo?.vehiculos;
		const tieneMatricula = Boolean(vehiculo?.matricula?.trim());
		const vehiculoManual = datosVehiculo.vehiculoManual;
		const conductor = riesgo?.conductores?.find((item) => item.conductorHabitual) ?? riesgo?.conductores?.[0];
		const segundoConductor = riesgo?.conductores?.find((item) => item !== conductor);
		const tomador = this.mapearPersona(proyecto.tomador ?? conductor);
		const propietario = this.mapearPersona(riesgo?.propietario ?? proyecto.tomador ?? conductor);
		const conductorPrincipal = this.mapearPersona(conductor);
		const esTomadorConductorPrincipal = esMismaPersona(proyecto.tomador, conductor);
		const esTomadorPropietarioVehiculo = esMismaPersona(proyecto.tomador, riesgo?.propietario);
		const fechaNacimiento = conductor?.fechaNacimiento ?? proyecto.tomador?.fechNaci ?? '';
		const [diaFechaNacimiento, mesFechaNacimiento, anioFechaNacimiento] = partirFecha(fechaNacimiento);
		const escenario = proyecto.salidaPrecio.escenarios?.find((item) => item.codigo === proyecto.salidaPrecio.datosCotizacion?.escenarioSeleccionado);
		const modalidad = escenario ? mapearModalidad(escenario) : undefined;
		const tieneAseguradora = Boolean(riesgo?.siniestralidad?.codigoCompania?.trim());
		const anioMatriculacion = extraerAnio(vehiculo?.fechaMatriculacion);
		const fechaEfectoPoliza = normalizarFechaIso(proyecto.contrato?.efectoPoliza);
		const iban = normalizarTexto(proyecto.pago?.numeroCuenta)?.replace(/\s/g, '').toUpperCase();
		const codigoBase7Recuperado = obtenerCodigoBase7(vehiculo);
		const versionSeleccionadaMatricula = seleccionarVersionMatricula(datosVehiculo.busqueda, codigoBase7Recuperado);
		const detallesMatricula = obtenerDetallesMatricula(datosVehiculo.busqueda, codigoBase7Recuperado);

		return {
			...INITIAL_INSURANCE_STATE,
			metadata: { identificador: proyecto.identificadorEmision, tipoFlujo: tieneMatricula ? 'MATRICULA' : 'MANUAL', proyectoRecuperado: true },
			diaFechaNacimiento,
			mesFechaNacimiento,
			anioFechaNacimiento,
			vehiculo: {
				detalles: vehiculoManual?.detalles ?? detallesMatricula,
				busqueda: datosVehiculo.busqueda,
				matricula: vehiculo?.matricula?.trim() || undefined,
				fechaPrimeraMatriculacion: vehiculo?.fechaMatriculacion,
				// P4 (mes/año opcional) permanece vacío si no se eligió. P7 usa este
				// año que sí puede reconstruirse desde la fecha definitiva guardada.
				anioPrimeraMatriculacion: tieneMatricula ? undefined : anioMatriculacion,
				marcaSeleccionada: vehiculoManual?.marcaSeleccionada,
				modeloSeleccionado: vehiculoManual?.modeloSeleccionado,
				versionSeleccionada: vehiculoManual?.versionSeleccionada ?? versionSeleccionadaMatricula,
				anioInicioFabricacionVersion: vehiculoManual?.anioInicioFabricacionVersion,
				// No se usa la primera versión de una búsqueda como sustituto: podría
				// marcar una fila diferente a la seleccionada antes de guardar.
				// El identificador del proyecto es la selección original. La respuesta
				// de catálogo completa sus datos, pero no debe sustituir esa selección.
				versionId: codigoBase7Recuperado ?? vehiculoManual?.versionId
			},
			historialRiesgo: {
				tieneAseguradora,
				aseguradoraSeleccionada: tieneAseguradora
					? { id: riesgo?.siniestralidad?.codigoCompania ?? '', nombre: riesgo?.siniestralidad?.codigoCompania ?? '', logoUrl: '' }
					: undefined,
				aniosAsegurado: tieneAseguradora ? String(riesgo?.siniestralidad?.aniosCompaniaAnterior ?? '') : undefined,
				numeroSiniestros: tieneAseguradora ? String(riesgo?.siniestralidad?.numeroSiniestros ?? '') : undefined,
				edadObtencionCarnet: edadEnFecha(conductor?.fechaCarne, fechaNacimiento)
			},
			// Un proyecto abierto desde el enlace de recuperación ya pasó P15.
			// Se refleja la aceptación visual solicitada para no pedirla de nuevo.
			datosFormularioActivo: { ...tomador, privacidadAceptada: true },
			roles: {
				datosTomador: tomador,
				datosPropietario: esTomadorPropietarioVehiculo ? undefined : propietario,
				datosConductorVehiculo: esTomadorConductorPrincipal ? undefined : conductorPrincipal,
				datosSegundoConductor: segundoConductor ? this.mapearPersona(segundoConductor) : undefined,
				esTomadorConductorPrincipal,
				esTomadorPropietarioVehiculo,
				quiereSegundoConductor: Boolean(segundoConductor)
			},
			contratacion: {
				aceptaciones: {},
				cotizacion: proyecto.salidaPrecio as unknown as AutoInsuranceState['contratacion']['cotizacion'],
				periodicidadPago: proyecto.negociacion?.periodicidadPago ?? proyecto.salidaPrecio.datosCotizacion?.codigoPeriodicidad,
				modalidadSeleccionada: modalidad,
				importeModalidadSeleccionada: modalidad?.primaTotal,
				ultimosDigitosPoliza: riesgo?.siniestralidad?.polizaCompania || undefined,
				fechaEfectoPoliza,
				iban,
				metodoPago: iban ? 'CUENTA_BANCARIA' : undefined
			}
		};
	}

	private mapearPersona(
		persona?: ProyectoRecuperadoTomadorDto | ProyectoRecuperadoConductorDto | ProyectoRecuperadoPropietarioDto
	): DatosPersona {
		const complemento = persona?.complemento?.trim() ?? '';
		return {
			...DATOS_PERSONA_VACIOS,
			nif: persona?.identificador ?? '',
			nombre: persona?.nombre ?? '',
			primerApellido: persona?.apellido1 ?? '',
			segundoApellido: persona?.apellido2 ?? '',
			sexo: persona?.sexo === 'H' || persona?.sexo === 'M' ? persona.sexo : null,
			fechaNacimiento: normalizarFechaIso(
				(persona && 'fechaNacimiento' in persona ? persona.fechaNacimiento : undefined) ??
				(persona && 'fechNaci' in persona ? persona.fechNaci : undefined)
			) ?? '',
			fechaEmisionCarnet:
				normalizarFechaIso(persona && 'fechaCarne' in persona ? persona.fechaCarne : undefined) ?? '',
			direccion: persona?.nombreCalle ?? '',
			numero: complemento,
			codigoPostal: persona?.codigoPostal ?? '',
			telefonoMovil: persona?.telefonoMovil ?? '',
			email: persona?.email ?? ''
		};
	}
}

function partirFecha(valor?: string): [string | undefined, string | undefined, string | undefined] {
	const partes = valor?.split(/[/-]/) ?? [];
	if (partes.length !== 3) return [undefined, undefined, undefined];
	return partes[0].length === 4 ? [partes[2], partes[1], partes[0]] : [partes[0], partes[1], partes[2]];
}

/**
 * La API puede devolver fechas como dd/MM/yyyy, yyyy-MM-dd o con hora ISO.
 * P7 sólo necesita el año elegido por la persona usuaria.
 */
function extraerAnio(valor?: string): string | undefined {
	return String(valor ?? '').match(/(?:19|20)\d{2}/)?.[0];
}

function normalizarFechaIso(valor?: string): string | undefined {
	const fecha = normalizarTexto(valor);
	if (!fecha) return undefined;
	const iso = /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/.exec(fecha);
	const local = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(fecha);
	const partes = iso
		? { anio: Number(iso[1]), mes: Number(iso[2]), dia: Number(iso[3]) }
		: local
			? { anio: Number(local[3]), mes: Number(local[2]), dia: Number(local[1]) }
			: undefined;
	if (!partes) return undefined;

	const fechaValidada = new Date(partes.anio, partes.mes - 1, partes.dia);
	if (
		fechaValidada.getFullYear() !== partes.anio ||
		fechaValidada.getMonth() !== partes.mes - 1 ||
		fechaValidada.getDate() !== partes.dia
	) {
		return undefined;
	}

	return `${partes.anio}-${String(partes.mes).padStart(2, '0')}-${String(partes.dia).padStart(2, '0')}`;
}

function edadEnFecha(carne?: string, nacimiento?: string): number | undefined {
	const [, , anioCarne] = partirFecha(carne);
	const [, , anioNacimiento] = partirFecha(nacimiento);
	const edad = Number(anioCarne) - Number(anioNacimiento);
	return Number.isFinite(edad) && edad > 0 ? edad : undefined;
}

function mapearModalidad(escenario: ProyectoRecuperadoEscenarioDto): Modalidad {
	return {
		codigo: escenario.codigo,
		descripcion: escenario.descripcion,
		orden: escenario.orden,
		agrupacion: escenario.agrupacion,
		primaTotal: escenario.primaTotal,
		primerRecibo: escenario.primerRecibo,
		restoRecibos: escenario.restoRecibos,
		franquicia: escenario.franquicia,
		coberturasIncluidas: escenario.coberturasObligatorias ?? [],
		coberturasOpcionales: escenario.coberturasOpcionales ?? [],
		derogacion: escenario.derogacion
	};
}

function esMismaPersona(
	primera?: ProyectoRecuperadoTomadorDto | ProyectoRecuperadoConductorDto | ProyectoRecuperadoPropietarioDto,
	segunda?: ProyectoRecuperadoTomadorDto | ProyectoRecuperadoConductorDto | ProyectoRecuperadoPropietarioDto
): boolean {
	const primerId = primera?.identificador?.trim().toUpperCase();
	const segundoId = segunda?.identificador?.trim().toUpperCase();
	return Boolean(primerId && segundoId && primerId === segundoId);
}

function normalizarTexto(valor: unknown): string | undefined {
	const normalizado = String(valor ?? '').trim();
	return normalizado || undefined;
}

function obtenerCodigoBase7(vehiculo?: { codigoBase7?: string }): string | undefined {
	return normalizarTexto(vehiculo?.codigoBase7);
}

/**
 * La búsqueda por matrícula devuelve la misma tabla que se muestra en P6.
 * Se conserva la fila cuyo identificador coincide con el guardado en el
 * proyecto para que la tabla y el resumen representen la elección original.
 */
function seleccionarVersionMatricula(busqueda?: BusquedaVehiculo, versionId?: string) {
	if (!busqueda || !versionId) return undefined;

	return mapVersionsToCarVersions(busqueda).find((version) => sonMismosVersionId(version.version.id, versionId));
}

function obtenerDetallesMatricula(busqueda?: BusquedaVehiculo, versionId?: string) {
	if (!busqueda || !versionId) return {};

	const version = busqueda.versiones.find((item) => sonMismosVersionId(item.version.id, versionId));
	if (!version) return {};

	return {
		combustible: normalizarCombustible(version.motorizacion.combustible),
		numeroPuertas: version.caracteristicas.numeroPuertas,
		numeroPlazas: version.caracteristicas.numeroPlazas
	};
}

function sonMismosVersionId(primero: string, segundo: string): boolean {
	const valorPrimero = normalizarTexto(primero);
	const valorSegundo = normalizarTexto(segundo);
	if (!valorPrimero || !valorSegundo) return false;
	if (valorPrimero === valorSegundo) return true;

	// Algunos contratos serializan el identificador numérico con ceros a la
	// izquierda. No se altera el valor guardado; sólo se normaliza al comparar.
	if (/^\d+$/.test(valorPrimero) && /^\d+$/.test(valorSegundo)) {
		return valorPrimero.replace(/^0+(?=\d)/, '') === valorSegundo.replace(/^0+(?=\d)/, '');
	}

	return false;
}

function normalizarCombustible(valor?: string): 'D' | 'G' | 'O' | undefined {
	const combustible = valor?.trim().toUpperCase();
	if (!combustible) return undefined;
	if (combustible === 'D' || combustible.startsWith('DIESEL')) return 'D';
	if (combustible === 'G' || combustible.startsWith('GASOLINA')) return 'G';
	return 'O';
}
