import type { EscenarioOT } from "./escenarios-ot";
import { duracionTaller } from "./produccion-prevista";

export function tiempoTranscurrido(minutos: number) {
  const dias = Math.floor(minutos / 1440);
  if (!dias) return duracionTaller(minutos);
  const resto = minutos % 1440;
  return dias + (dias === 1 ? " día" : " días") + (resto ? " " + duracionTaller(resto) : "");
}

export function agruparImpacto(filas: EscenarioOT["impacto"]["detalle"]) {
  const grupos = new Map<string, typeof filas>();
  for (const fila of filas) {
    const grupo = grupos.get(fila.numero);
    if (grupo) grupo.push(fila);
    else grupos.set(fila.numero, [fila]);
  }
  return Array.from(grupos, ([numero, productos]) => ({
    numero,
    productos,
    mayorDemora: Math.max(...productos.map((p) => p.demoraMin)),
    cambio: productos[0].cambio,
  }));
}

// Orden lexicográfico para que muchos minutos de ahorro nunca compensen
// un compromiso nuevo incumplido. Si hay empate se conserva prioridad normal.
export function recomendarEscenario(escenarios: EscenarioOT[], objetivo = "") {
  const normales = escenarios[0];
  if (!normales?.fecha || !normales.fin) return null;
  const limite = objetivo || normales.fecha;
  const opciones = escenarios.flatMap((e, i) => {
    if (!e.fin || !e.fecha || e.impacto.sinComparar || e.avisos.some((a) => a.productoId)) return [];
    const fecha = Date.parse(e.fecha);
    const cumple = e.fecha <= limite;
    const orden = [
      e.impacto.atrasos,
      e.vencidas,
      +!cumple,
      cumple ? 0 : fecha,
      e.impacto.pierdenMargen,
      e.sinMargen,
      e.impacto.ordenes,
      fecha,
      e.impacto.desplazados,
      e.tipo === "normal" ? 0 : 1,
      +e.fin,
    ];
    return [{ i, orden, cumple }];
  });
  opciones.sort((a, b) => {
    for (let k = 0; k < a.orden.length; k++) {
      const diferencia = a.orden[k] - b.orden[k];
      if (diferencia) return diferencia;
    }
    return 0;
  });
  const primera = opciones[0];
  if (!primera) return null;
  const propuesta = escenarios[primera.i];
  return {
    indice: primera.i,
    limite,
    cumple: primera.cumple,
    algunaCumple: opciones.some((o) => o.cumple),
    provisional:
      propuesta.condicional ||
      !!propuesta.impacto.atrasos ||
      !!propuesta.impacto.pierdenMargen ||
      !!propuesta.vencidas ||
      !!propuesta.sinMargen ||
      !primera.cumple,
    diferenciaOT: propuesta.impacto.ordenes - normales.impacto.ordenes,
  };
}
