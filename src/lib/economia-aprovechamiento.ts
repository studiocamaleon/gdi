import { balanceAcomodo, gruposCompatibles, type VistaMaterial } from "./aprovechamiento-orden";
import { acomodarRectangulos } from "../../apps/api/src/trabajos-medida/acomodo-rectangular";
import { applyCostingStrategy } from "../../apps/api/src/productos-servicios/nesting/costing";
import { normalizeMaterialUnit } from "./material-units";

type Plano = VistaMaterial["n"];
type Area = Parameters<typeof balanceAcomodo>[1];
type Grupo = ReturnType<typeof gruposCompatibles>[number];
const cercano = (a: number, b: number, tolerancia: number) => Math.abs(a - b) <= tolerancia + 1e-8;
const consumo = (n: Plano) =>
  n.substrates.reduce((sum, s) => sum + (s.kind === "roll" ? s.lengthMm / 1000 : s.count), 0);

/** El costo de la geometría ya está dentro de la línea. La merma adicional
 * son corridas extra y se separa antes de prorratear el área cobrada. */
function valorar(v: VistaMaterial, area: Area, precision: number) {
  const m = v.material;
  const total = m?.costoTotal;
  if (
    !m ||
    !total ||
    !(total > 0) ||
    !Number.isFinite(total) ||
    m.asignacionNestingCompuesto ||
    v.copias !== 1 ||
    v.n.composicionCompuesta ||
    v.n.layoutRegistradoLoteId ||
    v.n.metricasRaw?.layoutHeredadoDeImpresion
  )
    return null;
  const balance = balanceAcomodo(v.n, area);
  if (!balance || balance.patron) return null;
  const detalle = m.detalleCosteoNesting;
  const mermaPct = m.mermaAdicional?.porcentaje ?? 0;
  const factor = 1 + mermaPct / 100;
  const base = detalle?.totalCost ?? total / factor;
  if (!(base > 0) || factor < 1 || !cercano(total, base * factor, precision)) return null;
  const rollo = v.n.substrates[0].kind === "roll";
  const unidad = normalizeMaterialUnit(m.unidad ?? "");
  const soporteCompleto = rollo
    ? unidad === "metro_lineal"
    : ["placa", "hoja", "pliego"].includes(unidad);
  const estrategia =
    detalle?.strategy ??
    m.estrategiaCosto ??
    v.n.costingPreview?.strategy ??
    (soporteCompleto ? "simple" : null);
  const precio = detalle?.unitPrice ?? m.precioUnitario;
  const piezas = balance.util;
  const desperdicio = v.n.costingPreview?.wasteAreaMm2;
  let areaCobrada: number;
  if (estrategia === "m2-exact") areaCobrada = piezas;
  else if (
    estrategia === "simple" &&
    (detalle || soporteCompleto) &&
    precio &&
    cercano(consumo(v.n) * precio, base, precision)
  )
    areaCobrada = balance.superficie;
  else if (desperdicio != null && desperdicio >= 0) areaCobrada = piezas + desperdicio / 1e6;
  else if (detalle && detalle.pricePerM2 > 0) areaCobrada = base / detalle.pricePerM2;
  else return null;
  if (
    !(piezas > 0) ||
    !(areaCobrada > 0) ||
    !Number.isFinite(areaCobrada) ||
    areaCobrada < piezas - 1e-5 ||
    areaCobrada > balance.superficie + 1e-5
  )
    return null;
  const util = base * Math.min(1, piezas / areaCobrada);
  return {
    vista: v,
    base,
    total,
    util,
    sinOcupar: base - util,
    merma: Math.max(0, total - base),
    precio,
    estrategia,
    factor,
    rollo,
  };
}
type Valor = NonNullable<ReturnType<typeof valorar>>;

function costear(plano: Plano, valor: Valor) {
  const { precio, estrategia, rollo } = valor;
  if (!precio || !(precio > 0)) return null;
  if (rollo) {
    const unidad = normalizeMaterialUnit(valor.vista.material?.unidad ?? "");
    return estrategia === "simple" && unidad === "metro_lineal" ? consumo(plano) * precio : null;
  }
  // Los tramos dependen de la lista de escalones de la receta, ausente en
  // algunas trazas. Nunca reemplazarla por los escalones predeterminados.
  if (estrategia !== "simple" && estrategia !== "consumed-length") return null;
  const primero = plano.substrates[0];
  if (primero.kind !== "sheet") return null;
  const areaUtilMm2 = plano.placements.reduce((s, p) => s + p.widthMm * p.heightMm, 0);
  const margins = plano.visualConfig?.margins;
  return applyCostingStrategy({
    strategy: estrategia,
    unitPrice: precio,
    unitsNeeded: consumo(plano),
    totalPieces: plano.placements.length,
    nesting: {
      algorithm: "grid-2d-multi",
      placements: plano.placements,
      substrates: plano.substrates,
      metrics: {
        areaUtilMm2,
        areaTotalMm2: primero.widthMm * primero.heightMm,
        aprovechamientoPct: plano.aprovechamientoPct,
        trailingMarginMm: primero.widthMm > primero.heightMm ? margins?.rightMm : margins?.bottomMm,
      },
    },
  }).totalCost;
}

function comparar(g: Grupo, valores: Map<string, Valor>, precision: number) {
  const inicial = valores.get(g.vistas[0].id);
  if (!inicial) return null;
  let separado = 0;
  for (const v of g.vistas) {
    const dato = valores.get(v.id);
    if (
      !dato ||
      dato.estrategia !== inicial.estrategia ||
      dato.precio !== inicial.precio ||
      dato.factor !== inicial.factor
    )
      return null;
    const original = costear(v.n, dato);
    if (original === null || !cercano(original, dato.base, precision)) return null;
    separado += dato.total;
  }
  const junto = acomodarRectangulos(g.piezas, g.soporte);
  if (!junto) return null;
  const nuevo = costear(junto, inicial);
  if (nuevo === null) return null;
  const combinado = Math.round((nuevo * inicial.factor) / precision) * precision;
  const ahorro = Math.round((separado - combinado) / precision) * precision;
  if (ahorro <= 0 || !Number.isFinite(ahorro) || (g.vistas.length * precision) / 2 >= ahorro)
    return null;
  return {
    id: g.vistas[0].id,
    plano: junto,
    nombre: g.vistas[0].nombre,
    productos: g.vistas.map((v) => v.item.productoNombre),
    separado,
    combinado,
    ahorro,
  };
}

export function economiaAprovechamiento(
  vistas: VistaMaterial[],
  area: Area,
  decimales: number,
  distribuidas: Set<string>,
) {
  const precision = 10 ** -decimales;
  const valores = new Map<string, Valor>();
  for (const v of vistas) {
    const dato = valorar(v, area, precision);
    if (dato) valores.set(v.id, dato);
  }
  const oportunidades = gruposCompatibles(vistas).flatMap((g) => {
    if (g.vistas.some((v) => distribuidas.has(v.item.id))) return [];
    const alternativa = comparar(g, valores, precision);
    return alternativa ? [alternativa] : [];
  });
  return {
    soportes: [...valores.values()],
    oportunidades,
    ahorro: oportunidades.reduce((s, g) => s + g.ahorro, 0),
  };
}
export type EconomiaMateriales = ReturnType<typeof economiaAprovechamiento>;
