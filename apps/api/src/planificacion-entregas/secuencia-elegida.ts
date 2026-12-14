import type { SecuenciaElegida } from './secuencia-tipos';
import type { ResultadoPlanGuardado } from './planificacion-contrato';

/** Usar sólo la alternativa elegida y las mediciones por lote ya calculadas.
 * No exponer importes, archivos, fuentes ni las agendas de otras órdenes. */
export function secuenciaElegida(
  resultado: ResultadoPlanGuardado | null,
  id: string | null,
): SecuenciaElegida | null {
  const elegida =
    id && resultado?.resultado.alternativas.find((a) => a.id === id);
  if (
    !resultado ||
    !elegida ||
    elegida.reprogramacion ||
    !elegida.operaciones?.length ||
    !resultado.operaciones?.length ||
    !elegida.entregas?.every((e) => e.operacionesTerminales?.length)
  )
    return null;
  const operaciones = new Map(
    resultado.operaciones.map((op) => [op.codigo, op]),
  );
  const pasos = [];
  for (const lote of elegida.operaciones) {
    const operacion = operaciones.get(lote.operacion);
    if (!operacion || !lote.medicion) return null;
    const {
      nombre,
      familiaCodigo,
      plantillaCodigo,
      tecnologia,
      requiereMaquina,
      maquinaId,
      centroCostoId,
      tipoEjecucion,
    } = operacion;
    pasos.push({
      clave: lote.id,
      nombre,
      familiaCodigo,
      plantillaCodigo,
      tecnologia,
      requiereMaquina,
      maquinaId,
      centroCostoId: centroCostoId ?? null,
      materialSinImpresion: tipoEjecucion === 'material',
      predecesoras: lote.predecesoras,
      duracionMin: lote.medicion.preparacionMin + lote.medicion.ejecucionMin,
      demandaHumana: lote.medicion.demandaHumana,
    });
  }
  return {
    pasos,
    esperarCola: !!elegida.esperaCola,
    terminales: elegida.entregas.map((e) => ({
      clave: e.id,
      pasos: e.operacionesTerminales,
    })),
  };
}
