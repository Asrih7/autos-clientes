import { ChangeDetectionStrategy, Component, inject, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { BalButton, BalHeading, BalNotification } from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';
import { ConfirmacionContratacionStore } from '@mnv-autos/data';
import { PolizaContratadaComponent } from './poliza-contratada/poliza-contratada.component';

@Component({
	selector: 'lib-confirmacion-contratacion',
	imports: [BalButton, BalHeading, BalNotification, PolizaContratadaComponent, TranslocoDirective],
	templateUrl: './confirmacion-contratacion.component.html',
	styleUrl: './confirmacion-contratacion.component.scss',
	changeDetection: ChangeDetectionStrategy.OnPush
})
export class ConfirmacionContratacionComponent implements OnDestroy {
	private readonly router = inject(Router);
	private readonly store = inject(ConfirmacionContratacionStore);
	protected readonly resultado = this.store.resultado;

	public ngOnDestroy(): void {
		this.store.limpiar();
	}

	protected irInicio(): void {
		void this.router.navigate(['/tu-cliente']);
	}
}
