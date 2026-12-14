import { ChangeDetectionStrategy, Component, inject, signal, viewChild, effect } from '@angular/core';
import { Router } from '@angular/router';
import {
	BalButton,
	BalField,
	BalFieldControl,
	BalFieldLabel,
	BalHeading,
	BalIcon,
	BalInput,
	BalInputGroup,
	BalList,
	BalListItem,
	BalListItemContent,
	BalListItemIcon,
	BalPagination,
	BalPopup,
	BalSpinner,
	BalTag
} from '@baloise/ds-angular';
import { balBrandIconCarGreen, balBrandIconMotorbikeGreen } from '@baloise/ds-brand-icons';
import { balIconDownload, balIconMenuDots, balIconSearch, balIconTrash } from '@baloise/ds-icons';
import { TranslocoDirective } from '@jsverse/transloco';

import { EstadoProyecto, ProductoProyecto, ProyectoGuardado, RecuperacionProyectoStore } from '@mnv-autos/data';
import { ColumnaOrdenable, ProyectosListadoUiState } from './proyectos-listado-ui.state';

export const COLORES_ESTADO: Readonly<Record<EstadoProyecto, 'yellow' | 'grey' | 'green' | 'red'>> = {
	simulacion: 'yellow',
	incompleto: 'yellow',
	guardado: 'yellow',
	completo: 'green',
	derogacion_solicitada: 'grey',
	derogacion_aceptada: 'green',
	derogacion_rechazada: 'red'
};

const FORMATO_PRIMA = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

@Component({
	selector: 'lib-recuperar-proyectos',
	imports: [
		BalButton,
		BalField,
		BalFieldControl,
		BalFieldLabel,
		BalHeading,
		BalIcon,
		BalInput,
		BalInputGroup,
		BalList,
		BalListItem,
		BalListItemContent,
		BalListItemIcon,
		BalPagination,
		BalPopup,
		BalSpinner,
		BalTag,
		TranslocoDirective
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	templateUrl: './recuperar-proyectos.component.html',
	styleUrl: './recuperar-proyectos.component.scss'
})
export class RecuperarProyectosComponent {
	private readonly router = inject(Router);
	protected readonly recuperacionStore = inject(RecuperacionProyectoStore);

	private readonly menuAcciones = viewChild<BalPopup>('menuAcciones');
	private readonly proyectoAccionesSignal = signal<ProyectoGuardado | null>(null);

	protected readonly listado = new ProyectosListadoUiState();

	protected readonly isLoadingProject = this.recuperacionStore.isLoading;
	protected readonly proyectoAcciones = this.proyectoAccionesSignal.asReadonly();
	protected readonly columnas: readonly ColumnaOrdenable[] = [
		'numero',
		'producto',
		'documento',
		'nombre',
		'estado',
		'prima',
		'fecha'
	];

	protected readonly iconosProducto: Readonly<Record<ProductoProyecto, string>> = {
		auto: balBrandIconCarGreen,
		moto: balBrandIconMotorbikeGreen
	};
	protected readonly iconoBuscar = balIconSearch;
	protected readonly iconoMenu = balIconMenuDots;
	protected readonly iconoEliminar = balIconTrash;
	protected readonly iconoDescargar = balIconDownload;
	protected readonly coloresEstado = COLORES_ESTADO;

	constructor() {
		this.recuperacionStore.cargarListadoProyectos(undefined, true);

		effect(() => {
			const coreDataArray = this.recuperacionStore.proyectosList();
			this.listado.actualizarDatosBase(coreDataArray);
		});
	}

	protected ejecutarRecuperacionDirecta(proyecto: ProyectoGuardado): void {
		if (!proyecto || !proyecto.numero) return;

		this.recuperacionStore.recuperarProyecto(proyecto).subscribe({
			next: (target) => void this.router.navigate([target.route]),
			error: (err) => console.error('Recovery tracking breakdown:', err)
		});
	}

	protected seleccionarProyecto(proyecto: ProyectoGuardado): void {
		this.proyectoAccionesSignal.set(proyecto);
		void this.menuAcciones()?.setMinWidth(192);
	}

	protected cerrarMenuAcciones(): void {
		void this.menuAcciones()?.dismiss();
	}

	protected onBuscar(event: CustomEvent<string | undefined>): void {
		this.listado.buscar(event.detail ?? '');
	}

	protected onCambiarPagina(event: CustomEvent<number>): void {
		this.listado.cambiarPagina(event.detail);
	}

	protected formatearPrima(prima: number | null): string {
		return prima === null ? '—' : FORMATO_PRIMA.format(prima);
	}

	protected formatearFecha(fecha: string): string {
		const [anio, mes, dia] = fecha.split('-');
		return `${dia}/${mes}/${anio}`;
	}
}
