import { FuncionalidadesEmpleado } from '../../../dtos/gestion-proyecto-request.dto';

export function mapFuncionalidadesEmpleadoBlock(): FuncionalidadesEmpleado {
	return {
        numeroExpedienteSGO: "",
        forzarSAS: false,
        forzarSINCO: false,
        nivelSiniestralidadRC: 1,
        nivelSiniestralidadDanios: 1
	};
}
