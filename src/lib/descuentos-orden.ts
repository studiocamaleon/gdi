import { trabajoMedidaDe } from "./trabajos-medida-api";
import type { PropuestaItem } from "./propuestas";
import { descuentoMontoDeItem } from "./orden-productos-presentacion";
import { metaCentroCopiado } from "./centro-copiado-api";

export type DescuentoInput = NonNullable<PropuestaItem["descuentoInput"]>;

/** Neto antes del descuento: base compartida por el preview y el motor. */
export function netoListaDeItem(item: PropuestaItem): number {
  const desglose = item.cotizacion.desglosePrecio;
  return (
    desglose?.descuento?.netoListaTotal ??
    desglose?.precioNetoTotal ??
    item.subtotal ??
    0
  );
}

/**
 * Aviso informativo para catálogo. Copiado consulta su contribución en Costos:
 * el margen de la recotización general no representa el precio del tarifario.
 * Un margen ausente (también por permisos) nunca equivale a un margen de cero.
 */
export function avisoMargenDescuento(
  items: readonly PropuestaItem[],
  verMargenes: boolean,
  objetivo = 15,
): string | null {
  if (!verMargenes) return null;
  const margenes = items
    .filter(
      (item) =>
        !metaCentroCopiado(item.jobContext) && descuentoMontoDeItem(item) > 0,
    )
    .map((item) => item.cotizacion.desglosePrecio?.margenEfectivoPct)
    .filter(
      (margen): margen is number =>
        typeof margen === "number" && Number.isFinite(margen),
    );
  const minimo = margenes.length ? Math.min(...margenes) : null;
  return minimo != null && minimo < objetivo
    ? `El margen queda en ${minimo.toLocaleString("es-AR", { maximumFractionDigits: 1 })}% en el producto más ajustado. Revisá antes de emitir.`
    : null;
}

/** La vista previa y la aplicación tienen que cubrir exactamente las mismas líneas. */
export function productosDescontables(
  items: PropuestaItem[],
  permisoTrabajoMedida: boolean,
  incluirMedida = true,
) {
  return items.filter((item) =>
    trabajoMedidaDe(item)
      ? permisoTrabajoMedida && incluirMedida
      : Boolean(item.jobContext && item.motorCodigo),
  );
}

/** Redondear el acumulado evita descontar de más cuando hay muchas líneas pequeñas. */
export function repartirDescuento(
  items: PropuestaItem[],
  monto: number,
  decimales: number,
) {
  const escala = 10 ** decimales;
  const pesos = items.map((item) => Math.round(netoListaDeItem(item) * escala));
  const total = pesos.reduce((suma, peso) => suma + peso, 0);
  const unidades = Math.round(monto * escala);
  let acumulado = 0;
  let repartido = 0;
  return pesos.map((peso) => {
    acumulado += peso;
    const hasta = total > 0 ? Math.round(unidades * (acumulado / total)) : 0;
    const importe = (hasta - repartido) / escala;
    repartido = hasta;
    return importe;
  });
}

/** El formulario y la recotización deben elegir los mismos productos y
 * asignar el último centavo a la misma línea. */
export function planDescuento(
  seleccion: PropuestaItem[],
  descuento: DescuentoInput | null,
  decimales: number,
  porProducto: boolean,
) {
  if (porProducto || descuento?.tipo !== "MONTO")
    return seleccion.map((item) => ({ item, descuento }));
  const partes = repartirDescuento(seleccion, descuento.valor, decimales);
  return seleccion.map((item, i) => ({
    item,
    descuento: partes[i] > 0 ? { tipo: "MONTO" as const, valor: partes[i] } : null,
  }));
}
