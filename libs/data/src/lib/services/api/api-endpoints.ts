export const AUTOS_API_ENDPOINTS = {
	cliente: {
		buscarDatosCliente: '/clientes/buscarDatosCliente',
		buscarPais: '/clientes/buscarPais',
		buscarProvincia: '/clientes/buscarProvincia',
		validarCotizar: '/emision/validar-cotizar'
	},
	configuracion: {
		campos: '/configuracion/campos',
		productos: '/configuracion/productos',
		iniciarProceso: '/emision/iniciar-proceso'
	},
	catalogo: {
		aseguradoras: '/catalogo/compania-aseguradoras',
		aniosCompaniaAnterior: '/catalogo/anios-compania-anterior',
		numeroSiniestros: '/catalogo/numero-siniestros',
		marcas: '/catalogo/marcas',
		modelos: '/catalogo/modelos',
		versiones: '/catalogo/versiones',
		tiposCarrozado: '/catalogo/tipos-carrozado',
		accesorios: '/catalogo/accesorios'
	},
	vehiculo: {
		busqueda: '/vehiculo/busqueda',
		tipoUso: '/vehiculo/tipo-uso',
		validarMatricula: '/vehiculo/validar-matricula'
	},
	produccion: {
		contratar: '/emision/contratar',
		generarProyecto: '/emision/generar-proyecto',
		solicitarDerogacion: '/emision/derogar'
	},
	poliza: {
		anterior: '/poliza/anterior' //PENDIENTE SISNET
	},
	recuperacion: {
		obtenerProyecto: '/emision/cotizar',
		listarProyectos: '/emision/proyectos/buscar' //PENDIENTE
	}
} as const;
