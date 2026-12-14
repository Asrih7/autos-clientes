import { Routes } from '@angular/router';
import { ProduccionComponent } from './produccion.component';
import { datosContratacionCompletaGuard, produccionWorkflowGuard } from './produccion.guard';

export const PRODUCCION_ROUTES: Routes = [
	{
		path: '',
		component: ProduccionComponent,
		canActivate: [produccionWorkflowGuard],
		children: [
			{
				path: 'datos-contratacion',
				loadComponent: () =>
					import('./datos-contratacion/datos-contratacion.component').then((m) => m.DatosContratacionComponent)
			},
			{
				path: 'resumen',
				canActivate: [datosContratacionCompletaGuard],
				loadComponent: () => import('./resumen/resumen.component').then((m) => m.ResumenComponent)
			},
			{
				path: 'guardar-proyecto',
				loadComponent: () =>
					import('./guardar-proyecto/guardar-proyecto.component').then((m) => m.GuardarProyectoComponent)
			},
			{
				path: 'derogacion',
				loadComponent: () =>
					import('./solicitar-derogaciones/solicitar-derogaciones.component').then(
						(m) => m.SolicitarDerogacionesComponent
					)
			},
		]
	}
];
