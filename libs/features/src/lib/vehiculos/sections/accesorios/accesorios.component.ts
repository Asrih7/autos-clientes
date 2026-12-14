import { Component, computed, input, output, signal } from '@angular/core';
import {
	BalField,
	BalFieldControl,
	BalRadioGroup,
	BalRadio,
	BalTabs,
	BalTabItem,
	BalInput,
	BalTag,
	BalCheckbox,
	BalFieldLabel,
	BalButton,
	BalCard,
	BalCheckboxGroup,
	BalContent,
	BalLabel,
	BalCheck,
	BalHeading,
	BalList,
	BalListItem,
	BalListItemContent,
	BalListItemTitle,
	BalListItemAccordionHead,
	BalListItemAccordionBody,
	BalNotification
} from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { ACCESORIO_MANUAL_ID, Accesorio, createAccesorioManual, VehiculoStateData } from '@mnv-autos/shared';

const TIPO_ACCESORIO_GENERICO = 'genericos';

const normalizarTexto = (texto: string): string =>
	texto.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

/** Un accesorio es genérico cuando su tipo se describe como "Genéricos" (ignora tildes y mayúsculas). */
const esTipoGenerico = (acc: Accesorio): boolean =>
	normalizarTexto(acc.descripcionTipoAccesorio ?? '') === TIPO_ACCESORIO_GENERICO;

@Component({
	selector: 'lib-accesorios',
	imports: [
		BalField,
		BalFieldControl,
		BalFieldLabel,
		BalRadioGroup,
		BalRadio,
		BalTabs,
		BalTabItem,
		BalInput,
		BalTag,
		BalCheckbox,
		BalButton,
		BalCard,
		BalCheckboxGroup,
		BalContent,
		BalLabel,
		BalCheck,
		BalHeading,
		BalList,
		BalListItem,
		BalListItemContent,
		BalListItemTitle,
		BalListItemAccordionHead,
		BalListItemAccordionBody,
		BalNotification,
		TranslocoDirective
	],
	templateUrl: './accesorios.component.html',
	styleUrl: './accesorios.component.scss'
})
export class AccesoriosComponent {
	public readonly flowState = input.required<VehiculoStateData>();
	public readonly accesoriosCatalog = input.required<Accesorio[]>();
	public readonly cargandoAccesorios = input.required<boolean>();

	public readonly accesoriosChanged = output<Partial<VehiculoStateData>>();
	public readonly confirmarAccesoriosTriggered = output<boolean>();

	protected readonly filtroBusqueda = signal<string>('');

	protected readonly accesoriosAgrupados = computed(() => {
		const catalogo = this.accesoriosCatalog();
		const busqueda = this.filtroBusqueda().toLowerCase().trim();
		const pestana = this.flowState().pestanaAccesoriosActiva ?? 'GENERICOS';

		const porPestana =
			pestana === 'GENERICOS'
				? catalogo.filter((a) => esTipoGenerico(a))
				: pestana === 'FABRICANTE'
					? catalogo.filter((a) => !esTipoGenerico(a))
					: catalogo;

		const filtrados = busqueda ? porPestana.filter((a) => a.descripcion.toLowerCase().includes(busqueda)) : porPestana;

		const grupos: { [key: string]: Accesorio[] } = {};
		filtrados.forEach((acc) => {
			if (!grupos[acc.categoria]) grupos[acc.categoria] = [];
			grupos[acc.categoria].push(acc);
		});

		return Object.entries(grupos).map(([categoria, items]) => {
			const descripcion = items.find((item) => item.descripcionTipoAccesorio?.trim())?.descripcionTipoAccesorio?.trim();
			return { categoria, etiqueta: descripcion || categoria, items };
		});
	});

	protected readonly botonConfirmarDeshabilitado = computed<boolean>(() => {
		if (this.cargandoAccesorios()) return true;

		const tieneAccesorios = this.flowState().accesoriosSeleccionados.length > 0;
		return !tieneAccesorios;
	});

	protected readonly importeManualActual = computed<string>(() => {
		const manualAcc = this.flowState().accesoriosSeleccionados.find((a) => a.id === ACCESORIO_MANUAL_ID);
		return manualAcc ? manualAcc.precio.toString() : '';
	});

	protected onRadioFlujoChange(event: CustomEvent<string | number | boolean>): void {
		const seleccion = event.detail as 'SOLO_SERIE' | 'SI' | 'NO_DECLARAR';
		const esCatalogoVacio = this.accesoriosCatalog().length === 0;

		const targetSubTab = seleccion === 'SI' ? (esCatalogoVacio ? 'IMPORTE' : 'GENERICOS') : undefined;

		this.accesoriosChanged.emit({
			tipoDeclaracionAccesorios: seleccion,
			pestanaAccesoriosActiva: targetSubTab,
			accesoriosSeleccionados: []
		});

		const debeBloquearFooter = seleccion === 'SI' && !esCatalogoVacio;
		this.confirmarAccesoriosTriggered.emit(!debeBloquearFooter);
	}

	protected onSubTabChange(detail: string | undefined): void {
		const pestaña = detail as 'GENERICOS' | 'FABRICANTE' | 'IMPORTE';

		if (pestaña === 'IMPORTE') {
			this.accesoriosChanged.emit({
				pestanaAccesoriosActiva: pestaña,
				accesoriosSeleccionados: []
			});
			this.confirmarAccesoriosTriggered.emit(false);
		} else {
			// If moving away from IMPORTE back to lists, filter out the virtual manual item
			const cleanSeleccionados = this.flowState().accesoriosSeleccionados.filter((a) => a.id !== ACCESORIO_MANUAL_ID);
			this.accesoriosChanged.emit({
				pestanaAccesoriosActiva: pestaña,
				accesoriosSeleccionados: cleanSeleccionados
			});
			// Cambiar entre listas no altera la confirmación: solo invalida si se ha quitado el importe manual
			if (cleanSeleccionados.length !== this.flowState().accesoriosSeleccionados.length) {
				this.confirmarAccesoriosTriggered.emit(false);
			}
		}
	}

	protected toggleAccesorio(item: Accesorio, checked: boolean): void {
		const seleccionadosActuales = [...this.flowState().accesoriosSeleccionados];

		let nuevaSeleccion: Accesorio[];
		if (checked) {
			nuevaSeleccion = [...seleccionadosActuales, item];
		} else {
			nuevaSeleccion = seleccionadosActuales.filter((a) => a.id !== item.id);
		}

		this.accesoriosChanged.emit({ accesoriosSeleccionados: nuevaSeleccion });
		this.confirmarAccesoriosTriggered.emit(false);
	}

	protected removeAccesorioTag(item: Accesorio): void {
		const nuevaSeleccion = this.flowState().accesoriosSeleccionados.filter((a) => a.id !== item.id);
		this.accesoriosChanged.emit({ accesoriosSeleccionados: nuevaSeleccion });
		this.confirmarAccesoriosTriggered.emit(false);
	}

	protected onImporteManualChange(event: CustomEvent<string | undefined>): void {
		const valor = Number(event.detail);

		if (isNaN(valor) || valor <= 0) {
			this.accesoriosChanged.emit({ accesoriosSeleccionados: [] });
			this.confirmarAccesoriosTriggered.emit(false);
			return;
		}

		const accesorioManual = createAccesorioManual(valor, Number(this.flowState().modeloSeleccionado?.id));

		this.accesoriosChanged.emit({ accesoriosSeleccionados: [accesorioManual] });
		this.confirmarAccesoriosTriggered.emit(true);
	}

	protected isChecked(itemId: number): boolean {
		return this.flowState().accesoriosSeleccionados.some((a) => a.id === itemId);
	}

	protected confirmarSeleccionFinal(): void {
		this.confirmarAccesoriosTriggered.emit(true);
	}
}
