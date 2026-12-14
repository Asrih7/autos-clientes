import { ClienteStateData, createInitialClienteStateData } from '../models/cliente-state.model';

import { ConductoresStateData } from '../store/conductores.store';
import { SimulationSnapshot } from '../models/insurance-session.model';
import { createEmptyDireccion, createInitialVehiculoStateData, VehiculoStateData, createInitialIntervinientesState, createInitialSeguroAnteriorState, createInitialPersistedAltaState } from '@mnv-autos/shared';

export interface SimulationMappedStates {
    cliente: ClienteStateData;
    vehiculo: VehiculoStateData;
    conductores: ConductoresStateData;
}

function cloneOrEmpty<T extends object>(
    value: T | null | undefined
): Partial<T> {
    return value
        ? structuredClone(value)
        : {};
}

export function mapSimulationToFlowStates(
    simulation: SimulationSnapshot
): SimulationMappedStates {
    const initialCliente = createInitialClienteStateData();
    const initialVehiculo = createInitialVehiculoStateData(false);
    const initialIntervinientes = createInitialIntervinientesState();
    const initialSeguroAnterior = createInitialSeguroAnteriorState();
    const initialAlta = createInitialPersistedAltaState();

    const simulationCliente =
        cloneOrEmpty(simulation.cliente);

    const simulationVehiculo =
        cloneOrEmpty(simulation.vehiculo);

    const simulationConductores =
        simulation.conductores;

    return {
        cliente: {
            ...initialCliente,
            ...simulationCliente,

            tomador: {
                ...initialCliente.tomador,
                ...cloneOrEmpty(simulation.cliente?.tomador),

                direccion: {
                    ...createEmptyDireccion(),
                    ...cloneOrEmpty(
                        simulation.cliente?.tomador?.direccion
                    )
                }
            }
        },

        vehiculo: {
            ...initialVehiculo,
            ...simulationVehiculo
        },

        conductores: {
            intervinientes: {
                ...initialIntervinientes,
                ...cloneOrEmpty(
                    simulationConductores?.intervinientes
                )
            },

            seguroAnterior: {
                ...initialSeguroAnterior,
                ...cloneOrEmpty(
                    simulationConductores?.seguroAnterior
                )
            },

            alta: {
                ...initialAlta,
                ...cloneOrEmpty(
                    simulationConductores?.alta
                )
            }
        }
    };
}