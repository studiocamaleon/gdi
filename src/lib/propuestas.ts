import { claveFechaEnZona, sumarDiasAClave, ZONA_DEFAULT } from "./zona";
import type {
  AnalisisSvgFabricacion,
  CotizarResponse,
} from "@/lib/productos-servicios-api";
import { formatearMoneda, type Moneda } from "@/lib/moneda";
import type { BriefDisenoArchivoPendiente } from "@/lib/brief-diseno";

export type TipoPropuesta = "orden_trabajo" | "presupuesto";

// "libros"/"hojas" son variantes de conteo (se comportan como "unidad" en toda
// la lógica de área/lineal); sólo cambian la etiqueta que se muestra. Las usa el
// centro de copiado para distinguir un renglón encuadernado (libros) de hojas sueltas.
export type UnidadPropuesta =
  "unidad" | "m2" | "metro_lineal" | "libros" | "hojas";

export type CotizacionPropuestaSnapshot = NonNullable<
  CotizarResponse["cotizacion"]
>;

export type PasoProduccionPropuesta = {
  nombre: string;
  centroCosto: string;
  minutos: number;
  origen: "base" | "opcional" | "manual";
};

export type PropuestaItem = {
  grupoComercial?: string | null;
  listoEnMostrador?: boolean;
  listoEnMostradorEl?: string | null;
  listoEnMostradorPorNombre?: string | null;
  asignacionesPersonal?: import("../../apps/api/src/ordenes-trabajo/personal-previsto.contrato").EleccionPersonal[];
  id: string;
  cotizacionItemId?: string;
  trabajoMedidaHuella?: string;
  productoNombre: string;
  productoCodigo: string;
  motorCodigo: string;
  categoriaComercialCodigo: string;
  categoriaComercialNombre: string;
  subcategoriaComercialCodigo: string;
  subcategoriaComercialNombre: string;
  varianteNombre?: string;
  unidadMedida: UnidadPropuesta;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
  impuestoPorcentaje: number;
  impuestoMonto: number;
  total: number;
  fechaEntrega?: string;
  distribucionEntregas?: import("./planificacion-entregas").ResumenDistribucion | null;
  /**
   * TRANSITORIO (no se serializa ni se guarda): los PDF que se adjuntaron al
   * medir con el lector de planos. Se suben como Archivos del ítem al guardar
   * la orden (ver docs/planos-persistir-diseno.md). Vacío al rehidratar una
   * orden guardada — el PDF ya vive en R2.
   */
  planosPendientes?: File[];
  especificaciones: Record<string, string>;
  cotizacion: CotizacionPropuestaSnapshot;
  pasos: PasoProduccionPropuesta[];
  adicionales: string[];
  notaProduccion?: string;
  rutaAlternativaId?: string | null;
  jobContext?: Record<string, unknown>;
  /** Cache local del análisis validado para reabrir el editor sin reprocesar. */
  disenoVectorialAnalisis?: AnalisisSvgFabricacion;
  /**
   * Descuento comercial que el vendedor aplicó a ESTA línea. Sólo el input
   * ({ tipo, valor }); el efecto (monto, neto de lista, margen resultante) lo
   * calcula el motor y vuelve en `cotizacion.desglosePrecio.descuento`. Se
   * manda en cada (re)cotización para que sobreviva a los recálculos y se
   * persiste al emitir. Un descuento de ORDEN se materializa acá, prorrateado.
   * `cuponId` marca que vino de un cupón (F4): exento del gate de aprobación
   * y redimido al emitir la OT.
   */
  descuentoInput?: {
    tipo: "PORCENTAJE" | "MONTO";
    valor: number;
    cuponId?: string;
    /** Sólo para mostrar de qué cupón vino ("SORTEO2026"). */
    cuponCodigo?: string;
  } | null;
  atributosSchema: Array<{
    key: string;
    label: string;
    tipo: string;
    visible: boolean;
    orden: number;
  }>;
  /**
   * Archivos originales a subir a R2 cuando el ítem se persista como ORDEN_ITEM
   * (los PDF del centro de copiado). Sólo en memoria — no se serializa ni se
   * manda al backend; se sube por el flujo de Archivos al guardar la orden.
   */
  archivosPendientes?: File[];
  /**
   * Logos, imágenes y referencias elegidos dentro del brief. Se conservan en
   * memoria hasta que el ítem de la OT existe y pueden subirse con scope
   * ORDEN_ITEM. La metadata legible vive en jobContext.briefDiseno.
   */
  briefDisenoArchivosPendientes?: BriefDisenoArchivoPendiente[];
  /** Ítems persistidos cuyos adjuntos hereda al reemplazar una carga rápida. */
  archivosOrigenItemIds?: string[];
};

export type PropuestaCargoDirecto = {
  id: string;
  cargoDirectoCatalogoId: string;
  codigoSnapshot: string;
  nombreSnapshot: string;
  descripcionSnapshot?: string | null;
  modoCalculoSnapshot:
    "MONTO_FIJO_PLANO" | "PORCENTAJE_SOBRE_BASE" | "POR_UNIDAD_INPUT";
  configSnapshot: Record<string, unknown>;
  baseCalculo: number;
  cantidadInput?: number;
  montoNeto: number;
  impuestoPorcentaje: number;
  impuestoMonto: number;
  total: number;
  detalle: string;
  nota?: string;
  createdAt: string;
};

export type PropuestaResumen = {
  subtotal: number;
  impuestos: number;
  total: number;
  cantidadItems: number;
};

export { CANALES_VENTA } from "./canales-venta";

export function offsetDate(
  days: number,
  zona = ZONA_DEFAULT,
  ahora = new Date(),
) {
  return sumarDiasAClave(claveFechaEnZona(ahora, zona), days);
}

export function formatCurrency(value: number, moneda: Moneda) {
  return formatearMoneda(value, moneda, { decimales: 0 });
}

/**
 * Precio POR UNIDAD: muestra centavos cuando es chico (ej. tercerizado por
 * tanda: $0,10/u), pero entero para valores grandes. Los totales siguen usando
 * `formatCurrency` (enteros).
 */
export function formatUnitPrice(value: number, moneda: Moneda) {
  const digits = value !== 0 && Math.abs(value) < 100 ? 2 : 0;
  return formatearMoneda(value, moneda, { decimales: digits });
}

/**
 * Costo teórico de una unidad de material/consumible. A diferencia del precio
 * comercial, nunca se redondea a entero: un repuesto de $0,267 por click no
 * puede verse como "$0" mientras su total sí suma. Para valores menores a un
 * centavo aumenta la precisión hasta mostrar un dígito significativo.
 */
export function formatMaterialUnitPrice(value: number, moneda: Moneda) {
  const abs = Math.abs(value);
  const digits =
    abs > 0 && abs < 0.01
      ? Math.min(6, Math.max(2, Math.ceil(-Math.log10(abs)) + 1))
      : 2;
  return formatearMoneda(value, moneda, { decimales: digits });
}

export function formatUnidad(unidad: UnidadPropuesta) {
  if (unidad === "m2") return "m²";
  if (unidad === "metro_lineal") return "ml";
  if (unidad === "libros") return "libros";
  if (unidad === "hojas") return "hojas";
  return "u.";
}

export function calcularResumen(items: PropuestaItem[]): PropuestaResumen {
  return items.reduce<PropuestaResumen>(
    (acc, item) => ({
      subtotal: acc.subtotal + item.subtotal,
      impuestos: acc.impuestos + item.impuestoMonto,
      total: acc.total + item.total,
      cantidadItems: acc.cantidadItems + 1,
    }),
    { subtotal: 0, impuestos: 0, total: 0, cantidadItems: 0 },
  );
}

export function calcularCostoTotal(item: PropuestaItem) {
  return item.cotizacion.costos?.total ?? null;
}
