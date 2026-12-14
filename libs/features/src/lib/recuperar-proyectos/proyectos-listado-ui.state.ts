import { computed, signal } from '@angular/core';
import { ProyectoGuardado, EstadoProyecto } from '@mnv-autos/data';

export const FILAS_POR_PAGINA = 15;
type DireccionOrden = 'asc' | 'desc';

export type ColumnaOrdenable = 'numero' | 'producto' | 'documento' | 'nombre' | 'estado' | 'prima' | 'fecha';

const NOMBRES_ESTADO: Readonly<Record<EstadoProyecto, string>> = {
	simulacion: 'Simulación',
	incompleto: 'Incompleto',
	guardado: 'Guardado',
	completo: 'Completo',
	derogacion_solicitada: 'Derogación solicitada',
	derogacion_aceptada: 'Derogación aceptada',
	derogacion_rechazada: 'Derogación rechazada'
};
const NOMBRES_PRODUCTO: Readonly<Record<'auto' | 'moto', string>> = { auto: 'Auto', moto: 'Moto' };
const COMPARADOR = new Intl.Collator('es', { numeric: true, sensitivity: 'base' });

function normalizar(texto: string): string {
	return texto
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLocaleLowerCase('es')
		.trim();
}

export class ProyectosListadoUiState {
	private readonly proyectosSignal = signal<readonly ProyectoGuardado[]>([]);
	private readonly busquedaSignal = signal('');
	private readonly columnaSignal = signal<ColumnaOrdenable | null>(null);
	private readonly direccionSignal = signal<DireccionOrden>('asc');
	private readonly paginaSignal = signal(1);

	readonly columnaOrden = this.columnaSignal.asReadonly();
	readonly direccionOrden = this.direccionSignal.asReadonly();
	readonly pagina = this.paginaSignal.asReadonly();

	readonly proyectosOrdenados = computed(() => {
		const termino = normalizar(this.busquedaSignal());
		const filtrados = this.proyectosSignal().filter((p) =>
			normalizar(
				[p.numero, NOMBRES_PRODUCTO[p.producto], p.documento, p.nombre, NOMBRES_ESTADO[p.estado]].join(' ')
			).includes(termino)
		);
		const columna = this.columnaSignal();
		if (!columna) return filtrados;
		const direccion = this.direccionSignal() === 'asc' ? 1 : -1;
		return [...filtrados].sort((a, b) => {
			if (columna === 'prima') {
				if (a.prima === null) return b.prima === null ? 0 : 1;
				if (b.prima === null) return -1;
				return (a.prima - b.prima) * direccion;
			}
			if (columna === 'producto')
				return COMPARADOR.compare(NOMBRES_PRODUCTO[a.producto], NOMBRES_PRODUCTO[b.producto]) * direccion;
			if (columna === 'estado')
				return COMPARADOR.compare(NOMBRES_ESTADO[a.estado], NOMBRES_ESTADO[b.estado]) * direccion;
			return COMPARADOR.compare(a[columna] as string, b[columna] as string) * direccion;
		});
	});

	readonly totalResultados = computed(() => this.proyectosOrdenados().length);
	readonly totalPaginas = computed(() => Math.ceil(this.totalResultados() / FILAS_POR_PAGINA));
	readonly proyectosVisibles = computed(() => {
		const inicio = (this.paginaSignal() - 1) * FILAS_POR_PAGINA;
		return this.proyectosOrdenados().slice(inicio, inicio + FILAS_POR_PAGINA);
	});

	public actualizarDatosBase(datos: readonly ProyectoGuardado[]): void {
		this.proyectosSignal.set(datos || []);
		this.paginaSignal.set(1);
	}

	buscar(termino: string): void {
		this.busquedaSignal.set(termino);
		this.paginaSignal.set(1);
	}

	ordenar(columna: ColumnaOrdenable): void {
		this.direccionSignal.set(this.columnaSignal() === columna && this.direccionSignal() === 'asc' ? 'desc' : 'asc');
		this.columnaSignal.set(columna);
		this.paginaSignal.set(1);
	}

	cambiarPagina(pagina: number): void {
		if (Number.isInteger(pagina) && pagina >= 1 && pagina <= this.totalPaginas()) {
			this.paginaSignal.set(pagina);
		}
	}

	ordenAria(columna: ColumnaOrdenable): 'ascending' | 'descending' | null {
		if (this.columnaSignal() !== columna) return null;
		return this.direccionSignal() === 'asc' ? 'ascending' : 'descending';
	}
}
