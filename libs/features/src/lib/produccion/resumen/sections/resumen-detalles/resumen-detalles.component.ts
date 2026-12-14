import { Component, computed, input, output } from '@angular/core';
import { BalCard, BalHeading } from '@baloise/ds-angular';
import { TranslocoDirective, TranslocoPipe } from '@jsverse/transloco';
import { IntervinienteResumen, ResumenViewData } from '@mnv-autos/data';
import { CardAccordionComponent } from '@mnv-autos/ui';

@Component({
	selector: 'lib-resumen-detalles',
	imports: [CardAccordionComponent, BalHeading, BalCard, TranslocoDirective, TranslocoPipe],
	templateUrl: './resumen-detalles.component.html',
	styleUrl: './resumen-detalles.component.scss'
})
export class ResumenDetallesComponent {
	data = input.required<ResumenViewData>();
	intervinientesIcon = input<string>('');
	primasCoberturasIcon = input<string>('');

	/**
	 * Título de la línea del tomador, igual que en la pantalla de conductores: indica si también es propietario
	 * y/o conductor habitual.
	 */
	protected readonly tituloTomador = computed(() => {
		const { tomadorEsPropietario, tomadorEsConductorHabitual } = this.data().intervinientes;
		const prefijo = 'features.conductores.sections.intervinientes.titulo_tomador';
		if (tomadorEsPropietario && tomadorEsConductorHabitual) return `${prefijo}_propietario_conductor`;
		if (tomadorEsPropietario) return `${prefijo}_propietario`;
		if (tomadorEsConductorHabitual) return `${prefijo}_conductor`;
		return prefijo;
	});

	/** El tomador siempre; propietario y conductor habitual solo cuando son otra persona. */
	protected readonly personas = computed(() => {
		const { tomador, propietario, conductorHabitual, conductoresOcasionales } = this.data().intervinientes;
		const filas: { rol: 'tomador' | 'propietario' | 'habitual' | 'ocasional'; persona: IntervinienteResumen }[] = [
			{ rol: 'tomador', persona: tomador }
		];
		if (propietario) filas.push({ rol: 'propietario', persona: propietario });
		if (conductorHabitual) filas.push({ rol: 'habitual', persona: conductorHabitual });
		conductoresOcasionales.forEach((persona) => filas.push({ rol: 'ocasional', persona }));
		return filas;
	});

	edit = output<string>();
}
