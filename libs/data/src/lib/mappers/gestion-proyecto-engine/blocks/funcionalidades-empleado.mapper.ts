import { FuncionalidadesEmpleadoContratacion } from '../../../dtos/gestion-proyecto-request.dto';

export function mapFuncionalidadesEmpleadoBlock(): FuncionalidadesEmpleadoContratacion {
	return {
		numeroExpedienteSGO: '',
		forzarSAS: false,
		forzarSINCO: false,
		nivelSiniestralidadRC: 0,
		nivelSiniestralidadDanios: 0
	};
}
