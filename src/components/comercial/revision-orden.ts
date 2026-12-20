import { reposicionTardia, type PrevisionMateriales } from "@/lib/prevision-materiales";
import type { PropuestaItem } from "@/lib/propuestas";
import type { ProduccionPrevista } from "@/lib/produccion-prevista";
import type { RentabilidadOrden } from "@/lib/rentabilidad-orden";
import { itemSinCostear } from "@/lib/costos-orden";
import { trabajoMedidaDe } from "@/lib/trabajos-medida-api";
import type { OrdenTab } from "./orden-ficha-presentacion";

export type AvisoOrden = {
  nivel: "error" | "advertencia" | "info";
  texto: string;
  tab: OrdenTab;
  campo?: "canal" | "horas" | "fecha" | "cliente";
  productoId?: string;
};

/** Una estimación global cubre el importe, pero no completa la carga del taller. */
export function revisarTrabajos(items: PropuestaItem[]) {
  const parciales: string[] = [];
  const estimados: string[] = [];
  const sinVincular: string[] = [];
  let pasosSinHoras = 0;
  let primerProducto: string | undefined;
  for (const item of items) {
    const trabajo = trabajoMedidaDe(item);
    if (!trabajo) continue;
    const faltan = trabajo.produccion
      ? (trabajo.operaciones?.filter((o) => o.horas == null).length ?? 0)
      : 0;
    if (faltan) {
      pasosSinHoras += faltan;
      primerProducto ??= item.id;
    }
    if (trabajo.costos?.modo === "TOTAL") estimados.push(item.productoNombre);
    else if (faltan) parciales.push(item.productoNombre);
    // Un importe manual de materiales no identifica variantes del inventario.
    if (
      !item.cotizacion.pasos?.some(
        (p) => p.activado !== false && p.materiales?.length,
      )
    ) {
      sinVincular.push(item.productoNombre);
    }
  }
  return { parciales, estimados, sinVincular, pasosSinHoras, primerProducto };
}

type ContextoRevision = {
  items: PropuestaItem[];
  trabajos: ReturnType<typeof revisarTrabajos>;
  cliente: boolean;
  canal: boolean;
  despachoIncompleto: boolean;
  bloqueoPagos?: string;
  mostrarPagos: boolean;
  verMargenes: boolean;
  rentabilidad?: RentabilidadOrden | null;
  hayAhorro?: boolean;
  mostrarMateriales: boolean;
  stock: PrevisionMateriales | null;
  errorStock: string | null;
  faltantes: number;
  produccion?: ProduccionPrevista;
  entrega?: {
    fecha: string | undefined;
    hoy: string;
    admiteDiferida: boolean;
    calculando: boolean;
    productos?: {
      id: string;
      fecha?: string;
      primeraParcial?: string;
      plazo?: "ok" | "tarde" | "sin-margen";
    }[];
  };
};

export function revisarOrden(c: ContextoRevision) {
  const avisos: AvisoOrden[] = [];
  const { trabajos, entrega, stock } = c;
  if (!c.cliente)
    avisos.push({
      nivel: "error",
      texto: "Asigná un cliente",
      tab: "datos",
      campo: "cliente",
    });
  if (!c.canal)
    avisos.push({
      nivel: "error",
      texto: "Elegí el canal de venta",
      tab: "datos",
      campo: "canal",
    });
  if (c.despachoIncompleto)
    avisos.push({
      nivel: "error",
      texto: "Completá el destino del despacho",
      tab: "datos",
    });
  if (!c.items.length)
    avisos.push({
      nivel: "error",
      texto: "Agregá un producto",
      tab: "productos",
    });
  if (c.bloqueoPagos)
    avisos.push({
      nivel: "error",
      texto: c.bloqueoPagos,
      tab: c.mostrarPagos ? "pagos" : "datos",
    });
  if (c.items.length && entrega) {
    const productos = entrega.productos ?? [];
    const vencido = productos.find((p) => p.fecha && p.fecha < entrega.hoy);
    const pendiente = productos.find((p) => !p.fecha);
    const obligatorio = productos.find((p) => {
      if (p.fecha) return false;
      const item = c.items.find((i) => i.id === p.id);
      return item && (item.listoEnMostrador || trabajoMedidaDe(item));
    });
    const ajustado =
      productos.find((p) => p.plazo === "tarde") ??
      productos.find((p) => p.plazo === "sin-margen");
    const fechaDe = (producto?: (typeof productos)[number]) => ({
      tab: producto ? ("productos" as const) : ("datos" as const),
      campo: "fecha" as const,
      productoId: producto?.id,
    });
    if (entrega.fecha && entrega.fecha < entrega.hoy) {
      avisos.push({
        nivel: "error",
        texto: "La fecha de entrega ya pasó",
        ...fechaDe(vencido),
      });
    } else if (!entrega.fecha && entrega.admiteDiferida && obligatorio) {
      const item = c.items.find((i) => i.id === obligatorio.id);
      avisos.push({
        nivel: "error",
        texto: item?.listoEnMostrador
          ? "Confirmá la entrega del producto listo en mostrador"
          : "Indicá la fecha acordada del trabajo a medida",
        ...fechaDe(obligatorio),
      });
    } else if (!entrega.fecha && !vencido) {
      avisos.push({
        nivel: entrega.calculando
          ? "info"
          : entrega.admiteDiferida
            ? "advertencia"
            : "error",
        texto: entrega.calculando
          ? "Calculando la entrega…"
          : entrega.admiteDiferida
            ? "Se emitirá con entrega por confirmar"
            : "Definí la fecha de entrega",
        ...fechaDe(pendiente),
      });
    }
    // La última entrega define la OT y puede ocultar una fecha anterior
    // vencida o demasiado ajustada para otro producto.
    if (vencido && (!entrega.fecha || entrega.fecha >= entrega.hoy)) {
      avisos.push({
        nivel: entrega.fecha ? "advertencia" : "error",
        texto: "Hay un producto con entrega vencida",
        ...fechaDe(vencido),
      });
    } else if (!vencido && ajustado && !entrega.calculando) {
      avisos.push({
        nivel: "advertencia",
        texto:
          ajustado.plazo === "tarde"
            ? "La producción terminaría después de la entrega elegida"
            : "La entrega deja menos margen que el sugerido por el taller",
        ...fechaDe(ajustado),
      });
    }
  }
  if (c.items.length && c.mostrarMateriales) {
    if (c.errorStock) {
      avisos.push({
        nivel: "advertencia",
        texto: "No se pudo verificar el stock",
        tab: "materiales",
      });
    } else if (stock && stock.estado !== "no_incluido") {
      if (
        c.faltantes ||
        stock.estado === "por_confirmar" ||
        stock.estado === "requiere_compra"
      ) {
        const texto =
          c.faltantes > 0
            ? `${c.faltantes} ${c.faltantes === 1 ? "material con faltante" : "materiales con faltantes"}`
            : "Revisá el abastecimiento";
        avisos.push({ nivel: "advertencia", texto, tab: "materiales" });
        if (
          [entrega?.fecha, ...(entrega?.productos ?? []).map((p) => p.primeraParcial ?? p.fecha)]
            .some((fecha) =>
              reposicionTardia(fecha, stock.estado === "por_confirmar" ? null : stock.disponibleDesde),
            )
        ) {
          avisos.push({
            nivel: "advertencia",
            texto: "La reposición puede demorar la entrega",
            tab: "materiales",
          });
        }
      }
      if (trabajos.sinVincular.length) {
        avisos.push({
          nivel: "advertencia",
          texto: "Stock sin verificar en trabajos a medida",
          tab: "materiales",
        });
      } else if (
        stock.estado === "inicio_sin_stock" ||
        stock.estado === "sin_control"
      ) {
        avisos.push({
          nivel: "info",
          texto: "Stock sin control activo",
          tab: "materiales",
        });
      }
    }
  }
  const n = trabajos.pasosSinHoras;
  if (c.produccion) {
    for (const texto of c.produccion.avisos)
      avisos.push({ nivel: "advertencia", texto, tab: "produccion" });
    if (c.produccion.historicos)
      avisos.push({ nivel: "info", texto: "Se usaron tiempos históricos del taller", tab: "produccion" });
  }
  if (n)
    avisos.push({
      nivel: "advertencia",
      texto: `${n} ${n === 1 ? "paso" : "pasos"} sin horas estimadas`,
      tab: "productos",
      campo: "horas",
      productoId: trabajos.primerProducto,
    });
  if (c.verMargenes) {
    if (c.items.some((i) => !i.cotizacion.costos)) {
      avisos.push({
        nivel: "advertencia",
        texto: "Falta el detalle de costos",
        tab: "costos",
      });
    } else if (c.items.some(itemSinCostear)) {
      avisos.push({
        nivel: "advertencia",
        texto: "Margen parcial por productos sin cotizar",
        tab: "costos",
      });
    } else if (trabajos.parciales.length) {
      avisos.push({
        nivel: "advertencia",
        texto: "Margen parcial por horas pendientes",
        tab: "costos",
      });
    } else if (trabajos.estimados.length) {
      avisos.push({
        nivel: "info",
        texto: "Margen con costos estimados",
        tab: "costos",
      });
    }
    const r = c.rentabilidad;
    if (r?.faltantes.length) {
      avisos.push({
        nivel: "advertencia", tab: "costos",
        texto: r.faltantes.length === 1
          ? "Revisá el precio de un material"
          : `Revisá el precio de ${r.faltantes.length} materiales`,
      });
    }
    if (r && !r.canje) {
      if (r.estado === "perdida")
        avisos.push({ nivel: "advertencia", texto: "La orden da pérdida", tab: "costos" });
      else if (r.estado === "bajo")
        avisos.push({ nivel: "advertencia", texto: `Margen de la orden inferior al ${r.objetivo}%`, tab: "costos" });
      if (r.ajustados.length)
        avisos.push({
          nivel: "advertencia", tab: "costos",
          texto: r.ajustados.length === 1
            ? "1 producto por debajo del margen objetivo"
            : `${r.ajustados.length} productos por debajo del margen objetivo`,
        });
      if (c.hayAhorro)
        avisos.push({ nivel: "info", texto: "Posible ahorro al producir juntos", tab: "costos" });
    }
  }
  return avisos;
}
