import { Route } from '@angular/router';
import { HeOCPSSOAuthGuardService } from '@archit-lib-helvetiang/core/ocp-sso';
import { confirmacionContratacionGuard, wizardGuard } from '@mnv-autos/core';

export const appRoutes: Route[] = [
  {
    path: 'confirmacion',
    canActivate: [HeOCPSSOAuthGuardService, confirmacionContratacionGuard],
    loadComponent: () =>
      import('@mnv-autos/features/produccion').then((m) => m.ConfirmacionContratacionComponent)
  },
  {
    path: 'recuperar-proyectos',
    canActivate: [HeOCPSSOAuthGuardService],
    loadComponent: () =>
      import('@mnv-autos/features').then((m) => m.RecuperarProyectosComponent)
  },
  {
    path: '',
    canActivate: [HeOCPSSOAuthGuardService],
    loadComponent: () => import('@mnv-autos/features/shell').then((m) => m.ShellComponent),
    children: [
      {
        path: '',
        redirectTo: 'tu-cliente',
        pathMatch: 'full'
      },
      {
        path: 'tu-cliente',
        canActivate: [wizardGuard],
        loadComponent: () => import('@mnv-autos/features/tu-cliente').then((m) => m.TuClienteComponent)
      },
      {
        path: 'vehiculos',
        canActivate: [wizardGuard],
        loadComponent: () => import('@mnv-autos/features/vehiculos').then((m) => m.VehiculosComponent)
      },
      {
        path: 'intervinientes',
        canActivate: [wizardGuard],
        loadComponent: () => import('@mnv-autos/features/conductores').then((m) => m.ConductoresComponent)
      },
      {
        path: 'primas-y-coberturas',
        canActivate: [wizardGuard],
        loadComponent: () => import('@mnv-autos/features/primas-y-coberturas').then((m) => m.PrimasYCoberturasComponent)
      },
      {
        path: 'produccion',
        canActivate: [wizardGuard],
        loadChildren: () => import('@mnv-autos/features/produccion').then((m) => m.PRODUCCION_ROUTES)
      }
    ]
  },
  {
    path: 'simulacion',
    pathMatch: 'full',
    canActivate: [HeOCPSSOAuthGuardService],
    loadComponent: () => import('@mnv-autos/features/simulacion').then((m) => m.SimulacionComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];

