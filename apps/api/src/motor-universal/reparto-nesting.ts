/** El último participante absorbe el residuo en ambos tipos de lote. */
function redondear(value: number, decimales = 2) {
  const factor = 10 ** decimales;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function asignarMonto(total: number, pesos: number[], decimales = 6) {
  const suma = pesos.reduce((acc, peso) => acc + Math.max(0, peso), 0);
  if (pesos.length === 0) return [];
  if (suma <= 0) {
    return asignarMonto(
      total,
      pesos.map(() => 1),
      decimales,
    );
  }
  const asignaciones: number[] = [];
  let acumulado = 0;
  for (let index = 0; index < pesos.length; index++) {
    const valor =
      index === pesos.length - 1
        ? redondear(total - acumulado, decimales)
        : redondear((total * Math.max(0, pesos[index])) / suma, decimales);
    asignaciones.push(valor);
    acumulado = redondear(acumulado + valor, decimales);
  }
  return asignaciones;
}
