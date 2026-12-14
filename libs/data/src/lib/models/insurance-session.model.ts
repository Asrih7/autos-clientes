// insurance-session.model.ts

import { ClienteStateData } from '../models/cliente-state.model';

import { ConductoresStateData } from '../store/conductores.store';
import { VehiculoStateData } from '@mnv-autos/shared';

export const SIMULATION_STORAGE_KEY =
    'MNV_AUTOS_SIMULACION_STATE';

export const FLOW_STORAGE_KEY =
    'MNV_AUTOS_FLOW_STATE';

export interface SimulationSnapshot {
    cliente: ClienteStateData;
    vehiculo: VehiculoStateData;
    conductores: ConductoresStateData;
}