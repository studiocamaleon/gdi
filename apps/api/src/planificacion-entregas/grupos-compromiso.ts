/** El compromiso se evalúa por producto o lote, incluyendo sus componentes.
 * Compartido por la reprogramación del taller y la simulación comercial. */
type Trabajo = {
  id: string;
  parentItemId?: string | null;
  loteEntregaId?: string | null;
};
export function gruposCompromiso<T extends Trabajo>(items: T[]) {
  const porId = new Map(items.map((i) => [i.id, i]));
  const grupos = new Map<string, T[]>();
  for (const item of items) {
    let raiz = item;
    const vistos = new Set([item.id]);
    while (
      raiz.parentItemId &&
      porId.has(raiz.parentItemId) &&
      !vistos.has(raiz.parentItemId)
    ) {
      const padre = porId.get(raiz.parentItemId)!;
      if (item.loteEntregaId && padre.loteEntregaId !== item.loteEntregaId)
        break;
      raiz = padre;
      vistos.add(raiz.id);
    }
    const clave = item.loteEntregaId ?? raiz.id;
    grupos.set(clave, [...(grupos.get(clave) ?? []), item]);
  }
  return [...grupos.values()];
}
