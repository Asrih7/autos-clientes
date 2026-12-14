import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { ConfirmacionContratacionStore } from '@mnv-autos/data';

export const confirmacionContratacionGuard: CanActivateFn = () =>
	inject(ConfirmacionContratacionStore).resultado() ? true : inject(Router).createUrlTree(['/tu-cliente']);
