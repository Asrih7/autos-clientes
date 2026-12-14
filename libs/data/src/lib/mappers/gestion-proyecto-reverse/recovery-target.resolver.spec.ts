import { EstadoProyecto } from '../../models/recuperacion-proyectos-view.model';
import { resolveRecoveryTarget } from './recovery-target.resolver';

describe('resolveRecoveryTarget', () => {
	it('lands simulacion projects on the first screen in COTIZACION mode', () => {
		expect(resolveRecoveryTarget('simulacion')).toEqual({
			route: '/tu-cliente',
			mode: 'COTIZACION',
			viewSelected: null
		});
	});

	it.each<EstadoProyecto>([
		'incompleto',
		'guardado',
		'derogacion_solicitada',
		'derogacion_aceptada',
		'derogacion_rechazada'
	])('lands %s projects on the price grid', (estado) => {
		expect(resolveRecoveryTarget(estado)).toEqual({
			route: '/primas-y-coberturas',
			mode: 'COTIZACION',
			viewSelected: null
		});
	});

	it('lands completo projects on the summary with RESUMEN view', () => {
		expect(resolveRecoveryTarget('completo')).toEqual({
			route: '/produccion/datos-contratacion',
			mode: 'COTIZACION',
			viewSelected: 'RESUMEN'
		});
	});
});
