import { Component, inject } from '@angular/core';
import { RouterModule } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { BalCard, BalCardContent, BalHeading, BalIcon, BalText } from '@baloise/ds-angular';
import { balIconAlertTriangle } from '@baloise/ds-icons';
import { AuthSessionService, NotificationListenerService } from '@mnv-autos/core';
@Component({
	imports: [RouterModule, TranslocoDirective, BalCard, BalCardContent, BalHeading, BalIcon, BalText],
	selector: 'app-root',
	templateUrl: './app.html',
	styleUrl: './app.scss'
})
export class App {
	private readonly _ = inject(NotificationListenerService);
	protected readonly session = inject(AuthSessionService);
	protected readonly iconoAviso = balIconAlertTriangle;
}
