import {
  calcularDescuentoUnitario,
  liquidarNetoUnitario,
  normalizarCargas,
  redondear,
} from "../../apps/api/src/productos-servicios/precio/liquidacion-precio";
import { liquidarVentaMedida } from "../../apps/api/src/trabajos-medida/liquidacion-medida";
import { getCantidadPrecio, recorrerPasosCotizados, type CostosOrdenConsolidado } from "./costos-orden";
import { netoListaDeItem, planDescuento, type DescuentoInput } from "./descuentos-orden";
import { trabajoMedidaDe } from "./trabajos-medida-api";
import { metaCentroCopiado } from "./centro-copiado-api";
import type { PropuestaItem } from "./propuestas";

type Estado = "incompleto" | "perdida" | "bajo" | "objetivo" | "sinVenta";
export function estadoMargen(
  neto: number,
  margen: number,
  objetivo: number,
  incompleto = false,
): Estado {
  if (incompleto || !Number.isFinite(margen) || !Number.isFinite(neto)) return "incompleto";
  if (margen < -1e-8) return "perdida";
  if (neto <= 0) return "sinVenta";
  return margen + 1e-8 < (neto * objetivo) / 100 ? "bajo" : "objetivo";
}

/** Un material con importe positivo ya fue costeado aunque el histórico no
 * conserve su precio unitario. El desgaste y las referencias de lote no se compran dos veces. */
function revisarMateriales(item: PropuestaItem) {
  const pendientes = new Set<string>();
  recorrerPasosCotizados(item.cotizacion, (paso) => {
    if (paso.activado === false) return;
    const materiales = [
      ...(paso.materiales ?? []),
      ...(paso.operacionesInternas ?? []).flatMap((op) =>
        op.activada === false ? [] : (op.materiales ?? []),
      ),
    ];
    for (const m of materiales) {
      if (
        m.tipoLineaCosto !== "MATERIAL" ||
        !(m.cantidad > 0) ||
        ("asignacionNestingCompuesto" in m && m.asignacionNestingCompuesto) ||
        m.precioUnitario > 0 ||
        m.costoTotal > 0
      )
        continue;
      pendientes.add(m.materialDisplayName || m.materialNombre || m.slotNombre || "Material");
    }
  });
  return [...pendientes];
}

export function analizarRentabilidad(
  items: PropuestaItem[],
  totales: CostosOrdenConsolidado,
  objetivo: number,
  canje = false,
) {
  const lineas = totales.lineas.map((l, i) => {
    const item = items[i];
    const trabajo = trabajoMedidaDe(item);
    const sinHoras =
      trabajo?.costos?.modo !== "TOTAL" &&
      trabajo?.produccion &&
      trabajo.operaciones?.some((op) => op.horas == null);
    const sinPrecio = revisarMateriales(item);
    const motivo = l.sinCostear
      ? "Sin cotizar"
      : sinHoras
        ? "Faltan horas"
        : sinPrecio.length
          ? "Revisar precio de material"
          : null;
    return {
      ...l,
      sinPrecio,
      motivo,
      estimado: trabajo?.costos?.modo === "TOTAL",
      estado: estadoMargen(l.desglose.precioNeto, l.desglose.margenMonto, objetivo, !!motivo),
    };
  });
  const parcial = lineas.some((l) => l.estado === "incompleto");
  const { precioNeto: neto, costoItems, costoTotal, margenMonto: margen } = totales;
  const base = margen + costoTotal;
  // Punto de equilibrio manteniendo el peso y la tasa efectiva de cada línea.
  const equilibrio = !parcial && !canje && neto > 0 && base > 0 ? (neto * costoTotal) / base : null;
  const disponible = base - (neto * objetivo) / 100;
  const ventaObjetivo =
    equilibrio !== null && disponible > 1e-8 ? (neto * costoTotal) / disponible : null;
  return {
    totales,
    objetivo,
    lineas,
    parcial,
    canje,
    equilibrio,
    ventaObjetivo,
    brutoProductos: neto - costoItems,
    estado: estadoMargen(neto, margen, objetivo, parcial || canje),
    faltantes: [...new Set(lineas.flatMap((l) => l.sinPrecio))],
    ajustados: lineas.filter((l) => l.estado === "bajo" || l.estado === "perdida"),
  };
}
export type RentabilidadOrden = ReturnType<typeof analizarRentabilidad>;

export type Escenario = {
  neto: number;
  bruto: number;
  comisiones: number;
  internos: number;
  margen: number;
  porcentaje: number | null;
  contribucion: number;
};

export function escenarioActual(t: CostosOrdenConsolidado): Escenario {
  return {
    neto: t.precioNeto,
    bruto: t.precioBruto,
    comisiones: t.comisionesTotal,
    internos: t.costosInternosTotal,
    margen: t.margenMonto,
    porcentaje: t.precioNeto > 0 ? t.margenPct : null,
    contribucion: t.contribucionMonto,
  };
}

type Precision = { moneda: number; precio: number };

/** Reemplaza los descuentos de la selección original. Las demás líneas
 * siguen al valor actual. No se crea otra cotización ni se envía la orden. */
export function prepararSimulador(
  datos: RentabilidadOrden,
  seleccion: PropuestaItem[],
  porProducto: boolean,
  dec: Precision,
) {
  if (datos.canje)
    return { error: "El canje tiene su propia liquidación. Revisá el margen en Fidelización." };
  if (datos.parcial)
    return { error: "Completá los costos y las horas pendientes para simular el margen." };
  if (!seleccion.length) return { error: "No hay productos seleccionados para simular." };
  const actual = escenarioActual(datos.totales);
  const lineas = new Map(datos.lineas.map((l) => [l.itemId, l.desglose]));
  const lista = seleccion.reduce((total, item) => total + netoListaDeItem(item), 0);
  const fijas = { ...actual };
  const calculos: Array<{
    d: NonNullable<PropuestaItem["cotizacion"]["desglosePrecio"]>;
    cantidad: number;
    protegido: number;
    compuesto: boolean;
    unitario: number;
    costo: number;
    manual: ReturnType<typeof trabajoMedidaDe>;
    cargas: ReturnType<typeof normalizarCargas>;
  }> = [];
  for (const item of seleccion) {
    if (metaCentroCopiado(item.jobContext))
      return {
        error:
          "El tarifario de Copiado requiere recotizar. Verificá el resultado en Costos al aplicar.",
      };
    const d = item.cotizacion.desglosePrecio;
    const cantidad = getCantidadPrecio(item.cotizacion, item.cantidad);
    const anterior = lineas.get(item.id);
    const protegido = d?.trasladoSinMargenUnitario ?? 0;
    const unitario = d?.descuento?.netoListaUnitario;
    const manual = trabajoMedidaDe(item);
    if (
      !d ||
      !anterior ||
      !(cantidad > 0) ||
      unitario == null ||
      !Number.isFinite(unitario) ||
      !(unitario >= protegido) ||
      !Array.isArray(d.impuestos) ||
      !Array.isArray(d.comisiones) ||
      !Number.isFinite(lista) ||
      !Number.isFinite(anterior.margenMonto) ||
      (item.cotizacion.costos?.cargosSinMargenTotal && d.trasladoSinMargenUnitario == null)
    )
      return {
        error: `Falta información de precio en «${item.productoNombre}». Volvé a cotizar ese producto.`,
      };
    let cargas;
    try {
      cargas = normalizarCargas(d.impuestos, d.comisiones);
    } catch {
      return { error: "Revisá los impuestos de la cotización." };
    }
    fijas.neto -= anterior.precioNeto;
    fijas.bruto -= anterior.precioBruto;
    fijas.comisiones -= anterior.comisionesTotal;
    fijas.internos -= anterior.costosInternosTotal;
    fijas.margen -= anterior.margenMonto;
    const compuesto =
      "desglosePricingCompuesto" in item.cotizacion && !!item.cotizacion.desglosePricingCompuesto;
    calculos.push({
      d,
      cantidad,
      protegido,
      compuesto,
      unitario,
      manual,
      cargas,
      costo: anterior.costo,
    });
  }
  const simular = (dto: DescuentoInput): Escenario | null => {
    if (
      !Number.isFinite(dto.valor) ||
      dto.valor < 0 ||
      dto.valor > (dto.tipo === "MONTO" ? lista : 100)
    )
      return null;
    const plan = planDescuento(seleccion, dto, dec.moneda, porProducto);
    const e = { ...fijas };
    try {
      for (const [
        i,
        { d, cantidad, protegido, compuesto, unitario, manual, cargas, costo },
      ] of calculos.entries()) {
        const descuento = plan[i].descuento;
        if (manual) {
          const m = liquidarVentaMedida(
            { ...manual, descuento },
            d.impuestos,
            d.comisiones,
            dec.precio,
          );
          e.neto += m.neto;
          e.bruto += m.total;
          e.internos += m.internos;
          e.comisiones += m.comision;
          e.margen += m.neto - m.comision - m.internos - costo;
        } else {
          const rebaja = calcularDescuentoUnitario(unitario - protegido, descuento, cantidad);
          // El pricing por bloques consolida al unitario redondeado antes de liquidar.
          const neto = compuesto ? redondear(unitario - rebaja, dec.precio) : unitario - rebaja;
          const p = liquidarNetoUnitario(neto, cantidad, cargas, dec.precio);
          const comision = p.totalComisiones * cantidad;
          const base = p.precioBase * cantidad;
          e.neto += p.precioNetoTotal;
          e.bruto += p.precioBrutoTotal;
          e.comisiones += comision;
          e.internos += Math.max(0, p.precioNetoTotal - base - comision);
          e.margen += base - costo;
        }
      }
    } catch {
      return null;
    }
    if (Math.abs(e.neto) < 1e-8) e.neto = 0;
    e.porcentaje = e.neto > 0 ? (100 * e.margen) / e.neto : null;
    e.contribucion = actual.contribucion + e.margen - actual.margen;
    return Object.values(e).every((v) => v === null || Number.isFinite(v)) ? e : null;
  };
  // Buscar por centavo o centésima de punto. Cada candidato atraviesa el
  // prorrateo y los redondeos del motor, incluso con una moneda sin decimales.
  const limite = (tipo: DescuentoInput["tipo"]) => {
    const escala = tipo === "MONTO" ? 10 ** dec.moneda : 100;
    let inferior = 0,
      superior = tipo === "MONTO" ? Math.round(lista * escala) : 10000;
    if (!Number.isSafeInteger(superior)) return null;
    const cumple = (n: number) => {
      const e = simular({ tipo, valor: n / escala });
      return e && estadoMargen(e.neto, e.margen, datos.objetivo) === "objetivo";
    };
    if (!cumple(0)) return null;
    while (inferior < superior) {
      const medio = inferior + Math.ceil((superior - inferior) / 2);
      if (cumple(medio)) inferior = medio;
      else superior = medio - 1;
    }
    return inferior / escala;
  };
  return { actual, simular, limite, lista };
}
