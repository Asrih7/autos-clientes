import { ApiCotizacionEscenarios, ApiCotizacionResponse } from "../dtos/cotizacion.dto";
import { GrupoEscenarios } from "../models/cotizacion.model";

const TODO_RIESGO_CODE = 'TR';

export function agruparEscenarios(cotizacion: ApiCotizacionResponse): GrupoEscenarios[] {
    const gruposMap = new Map<string, GrupoEscenarios>();

    cotizacion.escenarios.forEach((escenario: ApiCotizacionEscenarios) => {
        const agrupacion = escenario.agrupacion;

        // Si no existe el grupo que se menciona en el escenario, lo crea
        let grupo = gruposMap.get(agrupacion.codigo);
        if (!grupo) {
            grupo = {
                codigo: agrupacion.codigo,
                descripcion: agrupacion.descripcion,
                orden: agrupacion.orden,
                escenarios: []
            };
            gruposMap.set(agrupacion.codigo, grupo);
        }

        // Agrega el escenario al grupo correspondiente
        grupo.escenarios.push(escenario);
    });

    return Array.from(gruposMap.values())
        // Ordena escenarios dentro de cada grupo
        .map(grupo => ({
            ...grupo,
            escenarios: ordenarEscenarios(grupo)
        }))
        // Ordena grupos
        .sort((a, b) => a.orden - b.orden);
}

function ordenarEscenarios(
    grupo: GrupoEscenarios
): ApiCotizacionEscenarios[] {
    // Para grupo TODO_RIESGO ordena los escenario por franquicia de menor a mayor
    if (grupo.codigo === TODO_RIESGO_CODE) {
        return [...grupo.escenarios].sort(
            (a, b) => Number(a.franquicia) - Number(b.franquicia)
        );
    }

    return [...grupo.escenarios].sort(
        (a, b) => Number(a.orden) - Number(b.orden)
    );
}