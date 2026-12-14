import { Component, inject } from '@angular/core';
import { BalModalHeader, BalModalBody, BalButton, BalButtonGroup, BalModalService } from '@baloise/ds-angular';
import { TranslocoDirective } from '@jsverse/transloco';

@Component({
	selector: 'lib-aviso-no-encontrado',
	imports: [BalModalHeader, BalModalBody, BalButton, BalButtonGroup, TranslocoDirective],
	templateUrl: './aviso-no-encontrado.component.html',
	styleUrl: './aviso-no-encontrado.component.scss'
})
export class AvisoNoEncontradoComponent {
	private modalService = inject(BalModalService);

	closeModal(action: 'RETRY' | 'MANUAL') {
		this.modalService.dismiss({ action });
	}
}
