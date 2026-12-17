/** Cálculo puro compartido por la cotización y las simulaciones de una orden.
 * En catálogo las cargas se liquidan por unidad comercial de precio. */
type Tasa = {
  codigo: string;
  porcentaje: number;
  baseCalculo?: string;
  traslado?: string;
};
type DescuentoPrecio = { tipo: 'PORCENTAJE' | 'MONTO'; valor: number };
/**
 * Cargas impositivas/comerciales normalizadas para el cálculo.
 * Ver docs de `ImpuestoBaseCalculo` / `ImpuestoTraslado`.
 */
export interface CargasNormalizadas {
  /** % de impuestos POR_FUERA (IVA): se agregan al neto y se discriminan. */
  porFueraPct: number;
  /** % de costos POR_DENTRO con base NETO (IIBB). */
  internosNetoPct: number;
  /** % de costos POR_DENTRO con base BRUTO_COBRADO (imp. al cheque). */
  internosBrutoPct: number;
  /** % de comisiones con base NETO (vendedor). */
  comisionesNetoPct: number;
  /** % de comisiones con base BRUTO_COBRADO (pasarela de pago/tarjeta). */
  comisionesBrutoPct: number;
  /** 1 + porFueraPct/100 — factor neto→bruto. */
  factorPorFuera: number;
  /**
   * Carga interna total expresada como % del NETO, para el gross-up:
   * (internosNeto + comisionesNeto) + (internosBruto + comisionesBruto)×factorPorFuera.
   */
  cargaInternaNetoPct: number;
}

export function normalizarCargas(
  impuestos: Tasa[],
  comisiones: Tasa[],
  error: (mensaje: string) => Error = (mensaje) => new Error(mensaje),
): CargasNormalizadas {
  let porFueraPct = 0;
  let internosNetoPct = 0;
  let internosBrutoPct = 0;

  for (const imp of impuestos) {
    const traslado = imp.traslado ?? 'POR_DENTRO';
    const base = imp.baseCalculo ?? 'NETO';
    if (traslado === 'POR_FUERA') {
      if (base !== 'NETO') {
        throw error(
          `Impuesto "${imp.codigo}": un impuesto POR_FUERA (tipo IVA) solo puede calcularse sobre el NETO.`,
        );
      }
      porFueraPct += imp.porcentaje;
    } else if (base === 'BRUTO_COBRADO') {
      internosBrutoPct += imp.porcentaje;
    } else {
      internosNetoPct += imp.porcentaje;
    }
  }

  let comisionesNetoPct = 0;
  let comisionesBrutoPct = 0;
  for (const com of comisiones) {
    if ((com.baseCalculo ?? 'NETO') === 'BRUTO_COBRADO') {
      comisionesBrutoPct += com.porcentaje;
    } else {
      comisionesNetoPct += com.porcentaje;
    }
  }

  const factorPorFuera = 1 + porFueraPct / 100;
  const cargaInternaNetoPct =
    internosNetoPct +
    comisionesNetoPct +
    (internosBrutoPct + comisionesBrutoPct) * factorPorFuera;

  return {
    porFueraPct,
    internosNetoPct,
    internosBrutoPct,
    comisionesNetoPct,
    comisionesBrutoPct,
    factorPorFuera,
    cargaInternaNetoPct,
  };
}

/**
 * Cuánto se descuenta del neto de lista, POR UNIDAD. El `MONTO` es sobre el
 * neto total de la línea, así que se prorratea por cantidad. Clampeado para
 * no dejar el neto negativo y para ignorar valores <= 0.
 */
export function calcularDescuentoUnitario(
  netoLista: number,
  descuento: DescuentoPrecio | null | undefined,
  cantidad: number,
): number {
  if (!descuento || descuento.valor <= 0) return 0;
  if (descuento.tipo === 'PORCENTAJE') {
    const pct = Math.min(100, descuento.valor);
    return (netoLista * pct) / 100;
  }
  // MONTO: $ sobre el neto TOTAL de la línea → por unidad.
  if (cantidad <= 0) return 0;
  return Math.min(netoLista, descuento.valor / cantidad);
}

export function liquidarNetoUnitario(
  neto: number,
  cantidad: number,
  cargas: CargasNormalizadas,
  decimales: number,
) {
  const r = (n: number) => redondear(n, decimales);
  const impuestosPorFuera = r((neto * cargas.porFueraPct) / 100);
  const brutoUnitario = r(neto + impuestosPorFuera);
  const netoUnitario = r(neto);

  const costosInternos = r(
    (neto * cargas.internosNetoPct) / 100 +
      (brutoUnitario * cargas.internosBrutoPct) / 100,
  );
  const totalComisiones = r(
    (neto * cargas.comisionesNetoPct) / 100 +
      (brutoUnitario * cargas.comisionesBrutoPct) / 100,
  );
  const totalImpuestos = r(impuestosPorFuera + costosInternos);
  const precioBase = r(neto - costosInternos - totalComisiones);

  const precioNetoTotal = r(netoUnitario * cantidad);
  const precioBrutoTotal = r(brutoUnitario * cantidad);

  return {
    netoUnitario,
    brutoUnitario,
    totalImpuestos,
    totalComisiones,
    precioBase,
    precioNetoTotal,
    precioBrutoTotal,
  };
}
// ── Helpers ──────────────────────────────────────────────────────────

export function redondear(n: number, decimales = 2): number {
  const factor = Math.pow(10, decimales);
  return Math.round(n * factor) / factor;
}
