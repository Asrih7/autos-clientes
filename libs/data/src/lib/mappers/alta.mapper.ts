import { dateToIso, isoToDate, AltaState, PersistedAltaState } from '@mnv-autos/shared';


export function restoreAltaState(state: PersistedAltaState): AltaState {
	return {
		...state,
		fechaInicio: isoToDate(state.fechaInicio)
	};
}

export function serializeAlta(state: AltaState): PersistedAltaState {
	return {
		...state,
		fechaInicio: dateToIso(state.fechaInicio) ?? ''
	};
}
