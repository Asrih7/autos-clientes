import { dateToIso } from '../utils/date-handler';

export interface AltaState {
	fechaInicio: Date | null;
	confirmacion: boolean;
}

export interface PersistedAltaState {
	fechaInicio: string;
	confirmacion: boolean;
}

export function createInitialPersistedAltaState(): PersistedAltaState {
	return {
		fechaInicio: dateToIso(new Date()),
		confirmacion: false
	};
}
