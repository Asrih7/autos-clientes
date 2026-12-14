import { ConfirmacionContratacionStore } from './confirmacion-contratacion.store';

const respuesta = { identificadorCotizacion: 1, versionCotizacion: 1, numeroCotizacion: 200 };
const poliza = {
	nombreProducto: 'Póliza terceros + lunas',
	numeroPoliza: 'POL-123',
	cliente: 'Ana García',
	segmentacion: 'Platino',
	estado: 'Activa',
	estadoActivo: true,
	inicioCobertura: '10/09/2026',
	finCobertura: '10/09/2027',
	primaAnual: 369,
	moneda: 'EUR'
};

describe('ConfirmacionContratacionStore', () => {
	it('muestra confirmación pendiente con la respuesta actual de cotización', () => {
		const store = new ConfirmacionContratacionStore();
		store.guardarRespuesta(respuesta, true);

		expect(store.resultado()).toEqual({ tipo: 'pendiente', respuesta, recibirDomicilio: true });
	});

	it('muestra la póliza únicamente cuando todos los datos finales están completos', () => {
		const store = new ConfirmacionContratacionStore();
		store.guardarRespuesta(respuesta, false, { ...poliza, numeroPoliza: '' });
		expect(store.resultado()?.tipo).toBe('pendiente');

		store.guardarRespuesta(respuesta, false, poliza);
		expect(store.resultado()).toEqual({ tipo: 'contratada', poliza, recibirDomicilio: false });

		store.limpiar();
		expect(store.resultado()).toBeNull();
	});
});
