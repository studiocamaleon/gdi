import { medirPiezas, type PiezaMedida } from "../../apps/api/src/trabajos-medida/piezas-medida";
import { metaCentroCopiado } from "./centro-copiado-api";
import { cargasParaPreviewCopiado } from "./centro-copiado-contexto-pedido";
import {
  aplicarPiezasRectangulares,
  describirPiezas,
  resolverCantidadTrabajo,
} from "./cantidad-trabajo";
import type { PropuestaItem } from "./propuestas";
import type { TrabajoMedidaInput } from "./trabajos-medida-api";

export function trabajoReutilizable(input: TrabajoMedidaInput) {
  const trabajo = structuredClone(input);
  for (const key of [
    "clienteId",
    "tipoCambioId",
    "periodo",
    "anteriorItemId",
    "cotizacionId",
    "huellaCalculo",
    "descuento",
  ] as const)
    delete trabajo[key];
  return trabajo;
}

export function copiarConfiguracion(
  item: PropuestaItem,
  fechaEntrega: string,
  conservarGrupo: boolean,
) {
  // El precio se reemplaza con un cálculo nuevo antes de incorporar la copia.
  const copia = {
    ...item,
    id: crypto.randomUUID(),
    fechaEntrega,
    grupoComercial: conservarGrupo ? item.grupoComercial : null,
  };
  for (const key of [
    "cotizacionItemId",
    "trabajoMedidaHuella",
    "listoEnMostrador",
    "listoEnMostradorEl",
    "listoEnMostradorPorNombre",
    "asignacionesPersonal",
    "distribucionEntregas",
    "planosPendientes",
    "archivosPendientes",
    "archivosOrigenItemIds",
    "briefDisenoArchivosPendientes",
    "disenoVectorialAnalisis",
    "descuentoInput",
    "notaProduccion",
  ] as const)
    delete copia[key];
  const contexto = structuredClone(item.jobContext ?? {});
  for (const key of [
    "clienteId",
    "cotizacionId",
    "anteriorItemId",
    "tipoCambioId",
    "periodo",
    "descuento",
    "notasProduccion",
    "briefDiseno",
    "trabajoMedida",
  ])
    delete contexto[key];
  copia.jobContext = contexto;
  copia.atributosSchema = structuredClone(item.atributosSchema);
  copia.especificaciones = { ...item.especificaciones };
  copia.adicionales = [...item.adicionales];
  return copia;
}

export function esCopiado(item: PropuestaItem) {
  return item.productoCodigo === "SYS-IMPRESION-DOC" || !!metaCentroCopiado(item.jobContext);
}

export function seleccionRelacionada(items: PropuestaItem[], item: PropuestaItem) {
  const meta = metaCentroCopiado(item.jobContext);
  if (!meta?.grupoCargaId && !meta?.grupoTomoId) return [item];
  return items.filter((i) => {
    const otro = metaCentroCopiado(i.jobContext);
    return (
      (meta.grupoCargaId && meta.grupoCargaId === otro?.grupoCargaId) ||
      (meta.grupoTomoId && meta.grupoTomoId === otro?.grupoTomoId)
    );
  });
}

export function copiarCarga(items: PropuestaItem[], fecha: string, conservarGrupo: boolean) {
  const carga = crypto.randomUUID();
  const tomos = new Map<string, string>();
  return items.map((i) => {
    const copia = copiarConfiguracion(i, fecha, conservarGrupo);
    const meta = metaCentroCopiado(copia.jobContext);
    if (!meta)
      throw new Error("La impresión no conserva su configuración. Volvé a cargar los documentos.");
    meta.grupoCargaId = carga;
    if (meta.grupoTomoId) {
      const id = tomos.get(meta.grupoTomoId) ?? crypto.randomUUID();
      tomos.set(meta.grupoTomoId, id);
      meta.grupoTomoId = id;
    }
    delete meta.tandaImpresion;
    for (const doc of [meta, ...(meta.segmentos ?? [])]) {
      delete doc.archivoNombre;
      delete doc.archivoBytes;
    }
    return copia;
  });
}

function redimensionar(piezas: PiezaMedida[], factor: number) {
  return piezas.map((p) => {
    const n = p.cantidad * factor;
    if (!Number.isSafeInteger(Math.round(n)) || Math.round(n) < 1 || Math.abs(Math.round(n) - n) > 1e-7)
      throw new Error(
        "Esa cantidad deja piezas fraccionadas. Elegí una cantidad que respete la proporción de las medidas.",
      );
    return { ...p, cantidad: Math.round(n) };
  });
}

// Para trabajos por superficie se eligen piezas enteras y se muestra la
// superficie facturable que devuelve el motor, sin invertir un área redondeada.
export function cantidadBase(item: PropuestaItem) {
  const ctx = item.jobContext;
  const meta = metaCentroCopiado(ctx);
  if (meta) return (meta.esTomo ? meta.juegos : meta.copias) ?? 1;
  if (ctx?.modoCotizacionVectorial === "placas") return Number(ctx.placasVectorialesManuales ?? 1);
  const trabajo = ctx?.trabajoMedida as TrabajoMedidaInput | undefined;
  if (trabajo)
    return trabajo.formato
      ? (medirPiezas(trabajo.formato.piezas)?.unidades ?? item.cantidad)
      : trabajo.cantidad;
  if (ctx?.modoCotizacionLineal === "directo")
    return Number(ctx.metrosLineales ?? ctx.cantidadComercial ?? item.cantidad);
  return Number(ctx?.cantidad ?? item.cotizacion.cantidadPedida ?? item.cantidad);
}

export function pedidoParaCopias(item: PropuestaItem, items: PropuestaItem[], cantidad: number) {
  const meta = metaCentroCopiado(item.jobContext);
  const carga = cargasParaPreviewCopiado([item], [])[0];
  if (!meta || !carga?.documentos.length) throw new Error("Falta la configuración de impresión.");
  if (meta.copiasPorPagina?.length)
    throw new Error("Ajustá las copias por página en Impresiones rápidas.");
  if (item.descuentoInput) throw new Error("Quitá el descuento de la impresión antes de comparar.");
  return {
    grupoCargaId: meta.grupoCargaId ?? undefined,
    documentos: carga.documentos.map((d) => ({ ...d, copias: cantidad })),
    grupos: carga.grupos?.map((g) => ({ ...g, juegos: cantidad })),
    cargasPedido: cargasParaPreviewCopiado(items, [item]),
  };
}

export function usaPiezas(item: PropuestaItem) {
  if (esCopiado(item) || item.jobContext?.modoCotizacionVectorial) return false;
  const ctx = item.jobContext;
  const trabajo = ctx?.trabajoMedida as TrabajoMedidaInput | undefined;
  return (
    !!trabajo?.formato ||
    (ctx?.modoCotizacionLineal !== "directo" && Array.isArray(ctx?.piezas) && ctx.piezas.length > 0)
  );
}

export function contextoParaCantidad(item: PropuestaItem, cantidad: number) {
  const ctx = structuredClone(item.jobContext ?? {});
  const directo = ctx.modoCotizacionLineal === "directo";
  const placas = ctx.modoCotizacionVectorial === "placas";
  const vector = ctx.disenoVectorialFuente || ctx.disenosVectoriales || ctx.coleccionesVectoriales;
  if (!placas && ctx.modoCotizacionVectorial && !vector)
    throw new Error("El diseño no conserva la fuente original. Revisá el editor vectorial.");
  const originales = Array.isArray(ctx.piezas) ? (ctx.piezas as PiezaMedida[]) : [];
  const factor = cantidad / cantidadBase(item);
  const piezas = directo
    ? originales.map((p) => ({ ...p, altoMm: cantidad * 1000, cantidad: 1 }))
    : redimensionar(originales, factor);
  if (placas) {
    if (!(Number(ctx.metrosCortePorPlacaVectorial) > 0))
      throw new Error("Revisá los metros de corte por placa en el producto.");
    ctx.placasVectorialesManuales = cantidad;
    ctx.piezaPerimetroTotalM = cantidad * Number(ctx.metrosCortePorPlacaVectorial);
  } else if (vector) {
    // El motor reconstruye los contornos desde las fuentes originales.
    // No reemplazar el área y el perímetro reales por los del rectángulo.
    if (piezas.length) ctx.piezas = piezas;
    for (const key of ["piezaAreaTotalM2", "piezaPerimetroTotalM"]) {
      if (typeof ctx[key] === "number") ctx[key] *= factor;
    }
  } else aplicarPiezasRectangulares(ctx, piezas);
  if (directo) {
    ctx.cantidadComercialPricing = cantidad;
    ctx.cantidadComercial = cantidad;
    ctx.metrosLineales = cantidad;
    ctx.largoMaterialMm = cantidad * 1000;
  }
  for (const [key, value] of Object.entries(ctx)) {
    if (key.startsWith("tercerizado_") && value && typeof value === "object" && "cantidad" in value)
      ctx[key] = { ...value, cantidad: String(cantidad) };
  }
  ctx.cantidad = placas
    ? 1
    : vector
      ? cantidad
      : resolverCantidadTrabajo({
          cantidadItem: cantidad,
          cotizaLinealDirecto: directo,
          usaMedidaPersonalizada: ctx.medidaModo === "personalizada" && piezas.length > 0,
          piezas,
        });
  return ctx;
}

export function actualizarMedidas(item: PropuestaItem, ctx: Record<string, unknown>) {
  const specs = { ...item.especificaciones };
  let medidas = "";
  const placas = ctx.modoCotizacionVectorial === "placas";
  const vector = ctx.disenoVectorialFuente || ctx.disenosVectoriales || ctx.coleccionesVectoriales;
  if (placas || vector) {
    for (const { key, label } of item.atributosSchema) {
      if (!/medidas/i.test(label + " " + key)) continue;
      const anterior = specs[key];
      if (!anterior) continue;
      specs[key] = placas
        ? anterior.replace(
            /^[\d.]+ placas/,
            Number(ctx.placasVectorialesManuales).toLocaleString("es-AR") + " placas",
          )
        : anterior.replace(
            /^([\d.]+) u\. ×/gm,
            (_, n: string) =>
              (
                (Number(n.replaceAll(".", "")) * Number(ctx.cantidad)) /
                cantidadBase(item)
              ).toLocaleString("es-AR") + " u. ×",
          );
    }
    return specs;
  }
  if (ctx.modoCotizacionLineal === "directo")
    medidas = Number(ctx.metrosLineales).toLocaleString("es-AR") + " ml";
  else if (ctx.medidaModo === "personalizada" && Array.isArray(ctx.piezas)) {
    medidas = describirPiezas(ctx.piezas as PiezaMedida[]);
  }
  if (medidas)
    for (const { key, label } of item.atributosSchema) {
      if (
        ["medidas", "formato_medidas", "m2_medidas_instaladas"].includes(key) ||
        /^(medidas|formato y medidas|medidas instaladas)$/i.test(label)
      )
        specs[key] = medidas;
    }
  return specs;
}

export function repetirMedida(input: TrabajoMedidaInput, cantidad: number) {
  const t = trabajoReutilizable(input);
  const formato = t.formato;
  const base = formato ? medirPiezas(formato.piezas)?.unidades : t.cantidad;
  if (!base) throw new Error("Revisá las medidas del trabajo.");
  const factor = cantidad / base;
  if (formato) {
    formato.piezas = redimensionar(formato.piezas, factor);
    const medida = medirPiezas(formato.piezas);
    if (!medida) throw new Error("La cantidad excede el límite de las piezas.");
    t.cantidad = t.unidad === "m2" ? medida.facturable : medida.unidades;
  } else t.cantidad = cantidad;
  const escalar = (monto: number) => Math.round(monto * factor * 100) / 100;
  if (t.basePrecio === "TOTAL") t.precio = escalar(t.precio);
  t.costos.materiales = escalar(t.costos.materiales);
  if (factor !== 1 && t.costos.detalleMateriales) {
    const detalle =
      "Referencia de " +
      base.toLocaleString("es-AR") +
      " " +
      (formato ? "piezas" : t.unidad) +
      ". " +
      t.costos.detalleMateriales;
    if (detalle.length > 2000)
      throw new Error("Revisá el detalle de materiales antes de repetir el trabajo.");
    t.costos.detalleMateriales = detalle;
  }
  if (t.costos.totalEstimado != null) t.costos.totalEstimado = escalar(t.costos.totalEstimado);
  t.costos.otros.forEach((o) => {
    o.costo = escalar(o.costo);
  });
  t.operaciones.forEach((o) => {
    if (o.horas != null) o.horas = Math.round(o.horas * factor * 1e6) / 1e6;
  });
  return t;
}
