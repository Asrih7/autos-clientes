import { esEmpresa, Intervinientes, IntervinientesState, Person } from '@mnv-autos/shared';

/**
 * Todos los intervinientes tal como los ve el resto de la aplicación. El tomador es el cliente, así que se toma
 * de su estado; cuando es también propietario o conductor habitual, esa persona es el propio tomador y no una
 * copia. Una persona jurídica nunca es conductor habitual.
 */
export function combinarIntervinientes(tomador: Person, guardado: IntervinientesState): Intervinientes {
	const tomadorEsConductorHabitual = guardado.tomadorEsConductorHabitual && !esEmpresa(tomador.documento);

	return {
		...guardado,
		tomadorEsConductorHabitual,
		tomador,
		propietario: guardado.tomadorEsPropietario ? tomador : guardado.propietario,
		conductorHabitual: tomadorEsConductorHabitual ? tomador : guardado.conductorHabitual
	};
}

export interface IntervinientesSeparados {
	/** Lo que guarda el paso de conductores. */
	guardado: IntervinientesState;
	/** Carnet del tomador si ha cambiado: se escribe en el cliente, que es quien guarda al tomador. */
	carnetTomador: Pick<Person, 'tipoCarnet' | 'fechaObtencionCarnet'> | null;
}

/**
 * Inversa de `combinarIntervinientes`: reparte los intervinientes editados en pantalla entre lo que se guarda y el
 * carnet del tomador. La identidad del tomador no se edita aquí, y propietario y conductor habitual no se guardan
 * cuando son el propio tomador.
 */
export function separarIntervinientes(
	editados: Intervinientes,
	vista: Intervinientes,
	guardado: IntervinientesState
): IntervinientesSeparados {
	const carnetCambia =
		editados.tomador.tipoCarnet !== vista.tomador.tipoCarnet ||
		editados.tomador.fechaObtencionCarnet !== vista.tomador.fechaObtencionCarnet;

	return {
		carnetTomador: carnetCambia
			? { tipoCarnet: editados.tomador.tipoCarnet, fechaObtencionCarnet: editados.tomador.fechaObtencionCarnet }
			: null,
		guardado: {
			tomadorEsPropietario: editados.tomadorEsPropietario,
			// La vista fuerza false para una persona jurídica; no se pierde lo que eligió el usuario.
			tomadorEsConductorHabitual:
				editados.tomadorEsConductorHabitual === vista.tomadorEsConductorHabitual
					? guardado.tomadorEsConductorHabitual
					: editados.tomadorEsConductorHabitual,
			propietario: editados.tomadorEsPropietario ? guardado.propietario : editados.propietario,
			conductorHabitual: editados.tomadorEsConductorHabitual ? guardado.conductorHabitual : editados.conductorHabitual,
			conductoresOcasionales: editados.conductoresOcasionales
		}
	};
}
