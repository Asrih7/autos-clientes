import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type { DropdownOption } from '@mnv-autos/shared';
import { mapPaisesToOptions } from '../mappers/pais.mapper';
import { ClienteApiService } from '../services/api/cliente-api.service';

@Injectable({ providedIn: 'root' })
export class PaisesStore {
	private readonly api = inject(ClienteApiService);
	private readonly destroyRef = inject(DestroyRef);

	private readonly _options = signal<DropdownOption[]>([]);
	private readonly _loading = signal(false);
	private readonly _error = signal(false);

	readonly options = this._options.asReadonly();
	readonly loading = this._loading.asReadonly();
	readonly error = this._error.asReadonly();

	cargarPaises(): void {
		if (this._loading() || this._options().length > 0) return;

		this._loading.set(true);
		this._error.set(false);
		this.api
			.buscarPaises()
			.pipe(takeUntilDestroyed(this.destroyRef))
			.subscribe({
				next: (paises) => {
					const options = mapPaisesToOptions(paises);
					this._options.set(options);
					this._error.set(options.length === 0);
					this._loading.set(false);
				},
				error: () => {
					this._error.set(true);
					this._loading.set(false);
				}
			});
	}
}
