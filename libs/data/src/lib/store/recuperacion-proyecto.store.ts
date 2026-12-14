import { Injectable, inject, signal } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError, map, switchMap, tap, take } from 'rxjs/operators';
import { ClienteApiService } from '../services/api/cliente-api.service';
import { RecoveryTarget } from '../mappers/gestion-proyecto-reverse/recovery-target.resolver';
import { GlobalInsuranceStore } from './global-insurance.store';
import { NotificationBusService } from '@mnv-autos/shared';
import { RecuperacionProyectoApiService } from '../services/api/recuperacion-proyecto-api.service';
import { ProyectoGuardado } from '../models/recuperacion-proyectos-view.model';

@Injectable({
	providedIn: 'root'
})
export class RecuperacionProyectoStore {
	private readonly apiService = inject(RecuperacionProyectoApiService);
	private readonly clienteApi = inject(ClienteApiService);
	private readonly globalInsuranceStore = inject(GlobalInsuranceStore);
	private readonly notifyBus = inject(NotificationBusService);

	private readonly loadingItemSignal = signal<boolean>(false);
	private readonly loadingListSignal = signal<boolean>(false);
	private readonly proyectosSignal = signal<readonly ProyectoGuardado[]>([]);

	public readonly isLoading = this.loadingItemSignal.asReadonly();
	public readonly isLoadingList = this.loadingListSignal.asReadonly();
	public readonly proyectosList = this.proyectosSignal.asReadonly();

	public cargarListadoProyectos(filtro?: string, useMock = true): void {
		this.loadingListSignal.set(true);

		this.apiService
			.obtenerListadoProyectos(filtro, useMock)
			.pipe(
				take(1),
				catchError((err) => {
					this.loadingListSignal.set(false);
					this.notifyBus.emit(
						'recuperar_proyectos.notification_messages.cargar_listado_error',
						'error',
						undefined,
						true
					);
					return throwError(() => err);
				})
			)
			.subscribe((data) => {
				this.proyectosSignal.set(data);
				this.loadingListSignal.set(false);
			});
	}

	public recuperarProyecto(proyecto: Pick<ProyectoGuardado, 'numero' | 'estado'>): Observable<RecoveryTarget> {
		this.loadingItemSignal.set(true);
		return this.apiService.obtenerProyectoGuardado(proyecto.numero).pipe(
			take(1),
			// Province names come from a catalogue; the saved project only carries the code
			switchMap((res) =>
				this.clienteApi
					.obtenerProvinciasPorCodigo()
					.pipe(
						map((provincias) => this.globalInsuranceStore.hydrateFromRestoredProject(res, proyecto.estado, provincias))
					)
			),
			tap(() => this.loadingItemSignal.set(false)),
			catchError((err) => {
				this.loadingItemSignal.set(false);
				this.notifyBus.emit(
					'recuperar_proyectos.notification_messages.recuperar_proyecto_error',
					'error',
					undefined,
					true
				);
				return throwError(() => err);
			})
		);
	}
}
