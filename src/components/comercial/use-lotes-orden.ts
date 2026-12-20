"use client";

import { useMemo, useState } from "react";
import type { PropuestaItem } from "@/lib/propuestas";
import type { OrdenTrabajoDetalle } from "@/lib/ordenes-trabajo";
import type { VistaMaterial } from "@/lib/aprovechamiento-orden";
import {
  marcaLoteOT,
  planificarLoteOT,
  type PlanLoteOT,
  type SeleccionLoteOT,
} from "../../../apps/api/src/ordenes-trabajo/lote-orden";

type Contexto = {
  items: PropuestaItem[];
  orden?: OrdenTrabajoDetalle | null;
  decimales: number;
  habilitado: boolean;
  editando: boolean;
  distribuidos: Set<string>;
  fechasFijadas: Set<string>;
};

function calcular(ctx: Contexto, seleccion: SeleccionLoteOT[]) {
  const fechas = seleccion.map(({ indice }) => ctx.items[indice]?.fechaEntrega).filter(Boolean);
  if (new Set(fechas).size > 1)
    throw new Error(
      "Los productos tienen fechas diferentes. Acordá una misma entrega antes de agrupar.",
    );
  return planificarLoteOT(
    ctx.items.map((i) => ({
      nombre: i.productoNombre,
      productoId: i.cotizacion.productoId,
      trazabilidad: i.cotizacion,
      costos: i.cotizacion.costos,
      contexto: i.jobContext,
      cantidad: i.cantidad,
      listo: i.listoEnMostrador,
      distribuido: ctx.distribuidos.has(i.id) || !!i.distribucionEntregas?.entregas.length,
      asignado: !!i.asignacionesPersonal?.length,
    })),
    seleccion,
    ctx.decimales,
  );
}

function referencia(ctx: Contexto, plan: PlanLoteOT) {
  return {
    plan,
    entradas: plan.lineas.map((l) => {
      const i = ctx.items[l.indice];
      return {
        id: i.id,
        cotizacion: i.cotizacion,
        cantidad: i.cantidad,
        job: i.jobContext,
        fecha: ctx.fechasFijadas.has(i.id) ? i.fechaEntrega : null,
      };
    }),
  };
}
type Aplicado = ReturnType<typeof referencia>;
function vigente(ctx: Contexto, a: Aplicado) {
  return a.plan.lineas.every(({ indice }, k) => {
    const ref = a.entradas[k],
      i = ctx.items[indice];
    return (
      i &&
      ref.id === i.id &&
      ref.cotizacion === i.cotizacion &&
      ref.cantidad === i.cantidad &&
      ref.job === i.jobContext &&
      ref.fecha === (ctx.fechasFijadas.has(i.id) ? i.fechaEntrega : null) &&
      !i.listoEnMostrador &&
      !ctx.distribuidos.has(i.id) &&
      !i.distribucionEntregas?.entregas.length &&
      !i.asignacionesPersonal?.length
    );
  });
}
function inicial(ctx: Contexto, clave: string) {
  const grupos: Aplicado[] = [];
  let aviso = "";
  if (ctx.orden?.estado === "borrador" && ctx.habilitado) {
    for (const producto of ctx.orden.productos) {
      const marca = marcaLoteOT(producto.snapshot?.trazabilidad);
      if (!marca?.operativo) continue;
      try {
        const plan = calcular(ctx, marca.pedido.participantes);
        if (plan.pedido.huella !== marca.pedido.huella) throw new Error("Cambió el cálculo.");
        grupos.push(referencia(ctx, plan));
      } catch {
        aviso =
          "El borrador tiene una agrupación que requiere revisión. Volvé a simularla antes de guardar.";
      }
    }
  }
  return { clave, grupos, aviso, origen: ctx.items, modificado: false };
}

// Las cotizaciones originales siguen siendo las únicas entradas al guardado.
// La proyección alimenta en conjunto inventario, ETA, costos y rentabilidad.
export function useLotesOrden(ctx: Contexto) {
  const clave = [ctx.orden?.id, ctx.orden?.version, ctx.editando, ctx.habilitado].join("/");
  const [estado, setEstado] = useState(() => inicial(ctx, clave));
  let actual = estado;
  if (estado.clave !== clave) {
    actual = inicial(ctx, clave);
    setEstado(actual);
  } else if (ctx.orden && !ctx.editando && estado.origen !== ctx.items) {
    actual = inicial(ctx, clave);
    setEstado(actual);
  } else if (estado.grupos.some((a) => !vigente(ctx, a))) {
    actual = {
      ...estado,
      grupos: estado.grupos.filter((a) => vigente(ctx, a)),
      modificado: true,
      aviso:
        "Se deshizo la agrupación porque cambió un producto, su entrega o su asignación de personal. Volvé a simular los productos compatibles.",
    };
    setEstado(actual);
  }
  const { grupos, modificado, aviso } = actual;
  const items = useMemo(() => {
    if (!grupos.length) return ctx.items;
    const resultado = ctx.items.slice();
    for (const { plan } of grupos)
      for (const { indice, traza } of plan.lineas) {
        const i = resultado[indice];
        const cotizacion = {
          ...i.cotizacion,
          pasos: traza.pasos,
          costos: traza.costos,
          loteOrden: traza.loteOrden,
        } as unknown as PropuestaItem["cotizacion"];
        resultado[indice] = { ...i, cotizacion };
      }
    return resultado;
  }, [ctx.items, grupos]);
  const pedidos = useMemo(() => grupos.map((a) => a.plan.pedido), [grupos]);
  const editable = ctx.habilitado && (!ctx.orden || ctx.editando);
  // Para la vista por producto, también el participante puede consultar
  // el plano de su operativo. Inventario recibe sólo el original.
  const detalle = useMemo(() => {
    const planos = new Map(
      items.flatMap((i) => {
        const marca = marcaLoteOT(i.cotizacion);
        return marca?.lote ? [[marca.id, marca.lote] as const] : [];
      }),
    );
    return new Map(
      items.map((i) => {
        const marca = marcaLoteOT(i.cotizacion);
        const lote = marca && planos.get(marca.id);
        return [
          i.id,
          marca && lote && !marca.operativo
            ? { ...i, cotizacion: { ...i.cotizacion, loteOrden: { ...marca, lote } } }
            : i,
        ] as const;
      }),
    );
  }, [items]);
  function simular(vistas: VistaMaterial[]) {
    try {
      const plan = calcular(
        ctx,
        vistas.map((v) => ({
          indice: ctx.items.findIndex((i) => i.id === v.item.id),
          rutaPasoId: v.rutaPasoId ?? "",
        })),
      );
      return { plan };
    } catch (e) {
      return { error: e instanceof Error ? e.message : "No se pudo recalcular el lote." };
    }
  }
  return {
    items,
    pedidos,
    modificado,
    aviso,
    editable,
    simular,
    detalle,
    planes: grupos.map((g) => g.plan),
    aplicar(plan: PlanLoteOT) {
      if (
        !editable ||
        grupos.some((g) => g.plan.lineas.some((l) => plan.lineas.some((p) => p.indice === l.indice)))
      )
        return;
      setEstado({ ...actual, grupos: [...grupos, referencia(ctx, plan)], modificado: true, aviso: "" });
    },
    deshacer(plan: PlanLoteOT) {
      if (editable)
        setEstado({
          ...actual,
          grupos: grupos.filter((g) => g.plan !== plan),
          modificado: true,
          aviso: "",
        });
    },
  };
}
export type LotesOrden = ReturnType<typeof useLotesOrden>;
