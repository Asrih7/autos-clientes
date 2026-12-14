import { inject, Injectable } from '@angular/core';
import { GlobalInsuranceStore } from './global-insurance.store';
import { SimulacionStore } from './simulacion/simulacion.store';

@Injectable({ providedIn: 'root' })
export class RecuperacionSimulacionStore {
    private readonly simulationStore = inject(SimulacionStore);
    private readonly globalStore = inject(GlobalInsuranceStore);

    public async recuperarSimulacion(): Promise<boolean> {
        if (!this.simulationStore.isComplete()) {
            return false;
        }

        const snapshot = this.simulationStore.exportSnapshot();

        try {
            // Primero importamos y persistimos en destino.
            this.globalStore.hydrateFromSimulation(snapshot);

            // Solo eliminamos el origen cuando el destino se ha guardado.
            this.simulationStore.clearSession();

            return true;
        } catch (error) {
            console.error(
                'Ha fallado la recuperación de simulación: ',
                error
            );
            return false;
        }
    }
}