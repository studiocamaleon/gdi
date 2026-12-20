export type PiezaConCantidad = {
  cantidad: number;
};

type ResolverCantidadTrabajoInput = {
  cantidadItem: number;
  cotizaLinealDirecto: boolean;
  usaMedidaPersonalizada: boolean;
  piezas: PiezaConCantidad[];
};

/**
 * Resuelve la cantidad que recibe el motor de cotización.
 *
 * Las cantidades por pieza sólo reemplazan a la cantidad general cuando el
 * usuario eligió efectivamente una medida personalizada. Que el producto
 * admita esa modalidad no alcanza: con una medida predefinida, la fuente sigue
 * siendo el control «Cantidad» del ítem.
 */
export function resolverCantidadTrabajo({
  cantidadItem,
  cotizaLinealDirecto,
  usaMedidaPersonalizada,
  piezas,
}: ResolverCantidadTrabajoInput): number {
  if (cotizaLinealDirecto) return 1;
  if (!usaMedidaPersonalizada) return cantidadItem;

  return (
    piezas.reduce(
      (total, pieza) => total + (Number.isFinite(pieza.cantidad) ? pieza.cantidad : 0),
      0,
    ) || 1
  );
}

type PiezaRectangular = PiezaConCantidad & { anchoMm: number; altoMm: number };

/** Compartido por la configuración del producto y sus alternativas de cantidad. */
export function aplicarPiezasRectangulares(ctx: Record<string, unknown>, piezas: PiezaRectangular[]) {
  if (!piezas.length) return;
  ctx.piezas = piezas.map((pieza) => ({
    cantidad: pieza.cantidad,
    anchoMm: pieza.anchoMm,
    altoMm: pieza.altoMm,
  }));
  ctx.piezaAnchoMaxMm = Math.max(...piezas.map((pieza) => pieza.anchoMm));
  ctx.piezaAltoMaxMm = Math.max(...piezas.map((pieza) => pieza.altoMm));
  ctx.piezaAreaTotalM2 = piezas.reduce(
    (total, pieza) => total + (pieza.cantidad * pieza.anchoMm * pieza.altoMm) / 1_000_000,
    0,
  );
  ctx.piezaPerimetroTotalM = piezas.reduce((total, pieza) => {
    const perimetroMm = 2 * (pieza.anchoMm + pieza.altoMm);
    return total + (pieza.cantidad * perimetroMm) / 1000;
  }, 0);
  if (piezas.length === 1) {
    ctx.medidaCustomMm = {
      anchoMm: piezas[0].anchoMm,
      altoMm: piezas[0].altoMm,
    };
  }
}

export function describirPiezas(piezas: PiezaRectangular[]) {
  const cm = (mm: number) => (mm / 10).toLocaleString("es-AR", { maximumFractionDigits: 2 });
  // Agrupamos por medida sumando cantidades para mostrar "N u. × ancho x alto".
  // Sin esto, dos piezas del mismo tamaño (frecuente al leer varios PDF)
  // colapsaban a una sola línea perdiendo la cantidad. La cantidad lleva
  // "u." para que no se lea como una dimensión más ("100 × 2 × 2 cm").
  const grupos = new Map<string, number>();
  for (const pieza of piezas) {
    const medida = cm(pieza.anchoMm) + " x " + cm(pieza.altoMm) + " cm";
    const cantidad = Number.isFinite(pieza.cantidad) ? pieza.cantidad : 0;
    grupos.set(medida, (grupos.get(medida) ?? 0) + cantidad);
  }
  return Array.from(grupos.entries())
    .map(([medida, cantidad]) => `${cantidad.toLocaleString("es-AR")} u. × ${medida}`)
    .join("\n");
}
