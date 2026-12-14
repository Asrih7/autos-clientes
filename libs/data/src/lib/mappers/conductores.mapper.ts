import { DropdownOption, Intervinientes, Person } from "@mnv-autos/shared";
import { ConfiguracionCamposApiResponse } from "../models/configuracion.model";


export function mapTiposCarnet(tipoLice: ConfiguracionCamposApiResponse): DropdownOption[] {
    if (tipoLice?.valoresPosibles) {
        return tipoLice.valoresPosibles.map(t => ({
            label: t.valor,
            value: t.clave
        }))
    } else {
        return [];
    }
}

export function completarTipoCarnetPorDefecto(
    intervinientes: Intervinientes,
    codigo: string
): Intervinientes {
    const completar = (persona: Person, valor: string): Person =>
        persona.tipoCarnet?.trim() ? persona : { ...persona, tipoCarnet: valor };

    const codigoHabitual = intervinientes.tomadorEsConductorHabitual
        ? intervinientes.tomador.tipoCarnet?.trim() || intervinientes.conductorHabitual.tipoCarnet?.trim() || codigo
        : codigo;
    const tomador = intervinientes.tomadorEsConductorHabitual
        ? completar(intervinientes.tomador, codigoHabitual)
        : intervinientes.tomador;
    const conductorHabitual = intervinientes.tomadorEsConductorHabitual
        ? intervinientes.conductorHabitual.tipoCarnet === codigoHabitual
            ? intervinientes.conductorHabitual
            : { ...intervinientes.conductorHabitual, tipoCarnet: codigoHabitual }
        : completar(intervinientes.conductorHabitual, codigoHabitual);
    const conductoresOcasionales = intervinientes.conductoresOcasionales.map(persona => completar(persona, codigo));
    const ocasionalesSinCambios = conductoresOcasionales.every(
        (persona, indice) => persona === intervinientes.conductoresOcasionales[indice]
    );

    if (tomador === intervinientes.tomador &&
        conductorHabitual === intervinientes.conductorHabitual &&
        ocasionalesSinCambios) {
        return intervinientes;
    }

    return { ...intervinientes, tomador, conductorHabitual, conductoresOcasionales };
}
