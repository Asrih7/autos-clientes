import { inject } from '@angular/core';
import { CanActivateFn, Router, RouterStateSnapshot, ActivatedRouteSnapshot } from '@angular/router';
import { DatosContratacionStore, PrimasYCoberturasStore } from '@mnv-autos/data';

export const produccionWorkflowGuard: CanActivateFn = (
	route: ActivatedRouteSnapshot,
	state: RouterStateSnapshot 
) => {
	const router = inject(Router);
	const store = inject(PrimasYCoberturasStore);

	const viewSelection = store.state().viewSelected;

	const cleanUrl = state.url.split('?')[0]; 

	if (cleanUrl === '/produccion' || cleanUrl === '/produccion/') {
		switch (viewSelection) {
			case 'GUARDAR_PROYECTO':
				return router.createUrlTree(['/produccion/guardar-proyecto']);
			case 'DEROGACIONES':
				return router.createUrlTree(['/produccion/derogacion']);
			case 'RESUMEN':
			default:
				return router.createUrlTree(['/produccion/datos-contratacion']);
		}
	}

	return true;
};

/**
 * Resumen solo es accesible con la pantalla "Datos de contratación" completa; si no, se redirige a ella.
 */
export const datosContratacionCompletaGuard: CanActivateFn = () => {
	const router = inject(Router);
	const store = inject(DatosContratacionStore);

	return store.isComplete() ? true : router.createUrlTree(['/produccion/datos-contratacion']);
};
