import {
  calcularResumen,
  type PropuestaCargoDirecto,
  type PropuestaItem,
} from "./propuestas";

/** Presentación monetaria de snapshots. No modifica ni recotiza productos. */
export function formatCantidadItem(item: PropuestaItem) {
  const acceptsDecimals =
    item.unidadMedida === "m2" || item.unidadMedida === "metro_lineal";
  const maximumFractionDigits = acceptsDecimals ? 2 : 0;
  const minimumFractionDigits =
    acceptsDecimals && !Number.isInteger(item.cantidad) ? 2 : 0;

  return item.cantidad.toLocaleString("es-AR", {
    minimumFractionDigits,
    maximumFractionDigits,
  });
}

type ImpuestoResumenLinea = {
  key: string;
  nombre: string;
  porcentaje: number;
  monto: number;
};

function getImpuestosItemResumen(item: PropuestaItem) {
  const desglose = item.cotizacion.desglosePrecio;
  const lineas: ImpuestoResumenLinea[] = [];
  let ocultos = 0;

  if (!desglose) {
    return { visibles: lineas, ocultos };
  }

  // Solo los impuestos POR_FUERA (IVA) son líneas que se agregan al neto y
  // pueden mostrarse/ocultarse al cliente: su monto es % del neto. Los
  // POR_DENTRO (IIBB, imp. al cheque) son costos ya embebidos en el precio
  // neto — nunca se listan ni ajustan el subtotal.
  const netoTotal = desglose.precioNetoTotal ?? 0;
  for (const impuesto of desglose.impuestos ?? []) {
    if ((impuesto.traslado ?? "POR_DENTRO") !== "POR_FUERA") continue;
    const monto = netoTotal * (impuesto.porcentaje / 100);
    if (monto <= 0) continue;
    if (impuesto.desglosarCliente === false) {
      ocultos += monto;
      continue;
    }

    lineas.push({
      key: impuesto.catalogoId || impuesto.codigo || impuesto.nombre,
      nombre: impuesto.nombre,
      porcentaje: impuesto.porcentaje,
      monto,
    });
  }

  return { visibles: lineas, ocultos };
}

/** El motor ya redondeó en la moneda de la empresa. El formato compacto
 * de la tabla no debe cambiar el saldo, la vista lateral ni la emisión. */
export function getItemOrderVisibleAmounts(item: PropuestaItem, sinComprobante = false) {
  if (sinComprobante) return { subtotal: item.subtotal, impuestos: 0, total: item.subtotal };
  const { ocultos } = getImpuestosItemResumen(item);
  return {
    subtotal: item.subtotal + ocultos,
    impuestos: Math.max(0, item.impuestoMonto - ocultos),
    total: item.total,
  };
}

/** En tiradas largas el neto unitario redondeado por el motor puede generar
 * una diferencia respecto de la lista menos el descuento de la tirada. */
export function ajusteNetoPorUnidad(item: PropuestaItem) {
  const precio = item.cotizacion.desglosePrecio;
  const descuento = precio?.descuento;
  if (!descuento?.aplicado || descuento.netoListaTotal == null) return 0;
  return item.subtotal + descuento.montoTotal - descuento.netoListaTotal;
}

export function descuentoMontoDeItem(item: PropuestaItem): number {
  const descuento = item.cotizacion.desglosePrecio?.descuento;
  return descuento?.aplicado ? descuento.montoTotal : 0;
}

export function calcularResumenOrden(
  items: PropuestaItem[],
  cargosOrden: PropuestaCargoDirecto[],
) {
  const productos = calcularResumen(items);
  const cargosSubtotal = cargosOrden.reduce(
    (acc, cargo) => acc + cargo.montoNeto,
    0,
  );
  const cargosImpuestos = cargosOrden.reduce(
    (acc, cargo) => acc + cargo.impuestoMonto,
    0,
  );
  const cargosTotal = cargosOrden.reduce((acc, cargo) => acc + cargo.total, 0);

  return {
    productos,
    cargosSubtotal,
    cargosImpuestos,
    cargosTotal,
    subtotal: productos.subtotal + cargosSubtotal,
    impuestos: productos.impuestos + cargosImpuestos,
    total: productos.total + cargosTotal,
    cantidadItems: productos.cantidadItems,
  };
}
