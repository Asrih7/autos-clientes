export interface ProduccionStateData {
	// Status tracking flags for loading overlays and error banners
	isSubmitting: boolean;
	errorMsg: string | null;

	// Global metadata fields if needed later (or left blank for now)
	idConfirmacionTransaccion: string | null;
}


export function createInitialProduccionStateData(): ProduccionStateData {
	return {
		isSubmitting: false,
		errorMsg: null,
		idConfirmacionTransaccion: null
	};
}
