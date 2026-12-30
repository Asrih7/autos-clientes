import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslocoPipe } from '@jsverse/transloco';
import { DsButton, DsCard, DsCardContent, DsHeading, DsSpinner, DsText } from '@helvetia-design/angular';
import { InsuranceFlowService, InsuranceNavigationService } from '@mnv-autos-clientes/core';
import { CorePersistenceStore, RecuperarProyectoService } from '@mnv-autos-clientes/data';

@Component({
	selector: 'lib-recuperar-proyecto',
	imports: [DsButton, DsCard, DsCardContent, DsHeading, DsSpinner, DsText, TranslocoPipe],
	templateUrl: './recuperar-proyecto.component.html'
})
export class RecuperarProyectoComponent implements OnInit {
	private readonly route = inject(ActivatedRoute);
	private readonly router = inject(Router);
	private readonly recuperarProyecto = inject(RecuperarProyectoService);
	private readonly coreStore = inject(CorePersistenceStore);
	private readonly navigation = inject(InsuranceNavigationService);
	private readonly flow = inject(InsuranceFlowService);
	private readonly destroyRef = inject(DestroyRef);
	protected readonly error = signal(false);

	ngOnInit(): void {
		const idCotizacion = Number(this.route.snapshot.queryParamMap.get('idCotizacion'));
		if (!Number.isSafeInteger(idCotizacion) || idCotizacion <= 0) {
			this.error.set(true);
			return;
		}

		this.recuperarProyecto
			.recuperar(idCotizacion)
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: (state) => {
					this.coreStore.restaurarProyecto(state);
					const steps = this.flow.activeStepsMap();
					const destino = this.destinoRecuperado();
					this.navigation.hydrateNavigation(destino, steps.slice(0, steps.indexOf(destino)));
					void this.router.navigate([`/autos/${destino}`], { replaceUrl: true });
				},
				error: (error) => {
					console.error('Error recuperando el proyecto:', error);
					this.error.set(true);
				}
			});
	}

	private destinoRecuperado(): 'precios' | 'contratacion' {
		// Los cinco dígitos se guardan desde P17 como polizaCompania. Sin un campo
		// explícito de origen en backend, éste es el indicador disponible.
		return this.coreStore.globalSnapshot().contratacion.ultimosDigitosPoliza?.length === 5 ? 'contratacion' : 'precios';
	}

	protected irABusqueda(): void {
		this.coreStore.clearAllPersistence();
		this.navigation.hydrateNavigation('busqueda', []);
		void this.router.navigate(['/autos/busqueda'], { replaceUrl: true });
	}
}
