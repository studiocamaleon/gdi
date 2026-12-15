"use client";

import * as React from "react";
import {
  describirEta,
  fechaConfirmadaDeOrden,
  fechaRecomendadaEta,
} from "@/lib/eta-fechas";
import type { SimulacionItem } from "@/lib/flujo-produccion";
import { fechaFinalDistribucion } from "@/lib/planificacion-entregas";
import { offsetDate, type PropuestaItem } from "@/lib/propuestas";
import { trabajoMedidaDe } from "@/lib/trabajos-medida-api";
import { metaCentroCopiado } from "@/lib/centro-copiado-api";
import type { useEntregasPrevias } from "./use-entregas-previas";

type Opciones = {
  items: PropuestaItem[];
  setItems: React.Dispatch<React.SetStateAction<PropuestaItem[]>>;
  fechasFijadas: ReadonlySet<string>;
  entregasPrevias: ReturnType<typeof useEntregasPrevias>;
  demoraPorItem: Map<string, SimulacionItem> | null;
  calculando: boolean;
  zona: string;
  noLaborables?: Set<string>;
  margenPorProducto: (productoId?: string) => number;
  esOrden: boolean;
  existente: boolean;
  cotizando: boolean;
  conDemoraSistema: boolean;
  emitirYEntregar: boolean;
  fechaFinalVisible: string;
};

/** Distingue la sugerencia del taller de la fecha que se compromete al guardar. */
export function useFechasOrden({
  items,
  setItems,
  fechasFijadas,
  entregasPrevias,
  demoraPorItem,
  calculando,
  zona,
  noLaborables,
  margenPorProducto,
  esOrden,
  existente,
  cotizando,
  conDemoraSistema,
  emitirYEntregar,
  fechaFinalVisible,
}: Opciones) {
  const admiteFechaDiferida = esOrden && conDemoraSistema && !emitirYEntregar;
  const entregaPendiente =
    calculando &&
    (!esOrden ||
      (!emitirYEntregar &&
        items.some(
          (item) =>
            !item.fechaEntrega ||
            (!item.listoEnMostrador && !fechasFijadas.has(item.id)),
        )));
  const opciones = React.useCallback(
    (item: PropuestaItem) => ({
      margenDias: margenPorProducto(item.motorCodigo),
      noLaborables,
      zona,
    }),
    [margenPorProducto, noLaborables, zona],
  );

  const fechaAlEmitir = React.useCallback(
    (item: PropuestaItem) => {
      const pactada =
        entregasPrevias.fechaPara(item) ??
        fechaFinalDistribucion(item.distribucionEntregas);
      if (pactada) return pactada;
      if (item.listoEnMostrador)
        return item.fechaEntrega || offsetDate(0, zona);
      if (
        !admiteFechaDiferida ||
        fechasFijadas.has(item.id) ||
        trabajoMedidaDe(item)
      )
        return item.fechaEntrega || undefined;
      if (calculando || !demoraPorItem) return undefined;
      return (
        fechaRecomendadaEta(demoraPorItem.get(item.id), opciones(item)) ??
        undefined
      );
    },
    [
      entregasPrevias,
      admiteFechaDiferida,
      fechasFijadas,
      calculando,
      demoraPorItem,
      opciones,
      zona,
    ],
  );

  const entregasRevision = React.useMemo(() => {
    if (!cotizando || !esOrden || emitirYEntregar) return [];
    return items.map((item) => {
      const fecha = existente
        ? (fechaFinalDistribucion(item.distribucionEntregas) ??
          item.fechaEntrega)
        : fechaAlEmitir(item);
      const plazo =
        fecha && !item.listoEnMostrador && !calculando
          ? describirEta(demoraPorItem?.get(item.id), fecha, opciones(item))
              ?.nivel
          : undefined;
      // La fecha final sigue definiendo la OT. Para abastecimiento también
      // importa el primer compromiso de una distribución ya calculada.
      const distribucion = existente
        ? item.distribucionEntregas
        : entregasPrevias.propsPara(item).distribucion ?? item.distribucionEntregas;
      const primeraParcial = distribucion?.elegida
        ? distribucion.entregas
            .map((e) => e.fechaSolicitada || e.fechaSugerida)
            .filter((f): f is string => !!f)
            .sort()[0]
        : undefined;
      const sugerida = !!fecha && !item.listoEnMostrador && !fechasFijadas.has(item.id) &&
        !distribucion?.elegida && conDemoraSistema;
      return { id: item.id, fecha: fecha || undefined, sugerida, plazo, primeraParcial };
    });
  }, [
    cotizando,
    esOrden,
    emitirYEntregar,
    items,
    existente,
    fechasFijadas,
    conDemoraSistema,
    fechaAlEmitir,
    entregasPrevias,
    calculando,
    demoraPorItem,
    opciones,
  ]);
  const fechaNuevaOT =
    !existente && admiteFechaDiferida
      ? fechaConfirmadaDeOrden(entregasRevision.map((p) => p.fecha))
      : fechaFinalVisible;

  // Al recibir una simulación, respetar lo que el vendedor haya fijado
  // mientras corría. Editar una fecha no debe volver a aplicar el resultado.
  const aplicarSimulacion = React.useEffectEvent(
    (demoras: Map<string, SimulacionItem>) => {
      setItems((current) => {
        let cambio = false;
        const next = current.map((item) => {
          if (fechasFijadas.has(item.id) || item.listoEnMostrador) return item;
          const recomendada = fechaRecomendadaEta(
            demoras.get(item.id),
            opciones(item),
          );
          // Copiado conserva su fecha comercial hasta confirmar la sugerencia.
          const fecha =
            recomendada ??
            (metaCentroCopiado(item.jobContext)
              ? item.fechaEntrega || offsetDate(0, zona)
              : "");
          if (item.fechaEntrega === fecha) return item;
          cambio = true;
          return { ...item, fechaEntrega: fecha };
        });
        return cambio ? next : current;
      });
    },
  );
  React.useEffect(() => {
    if (demoraPorItem) aplicarSimulacion(demoraPorItem);
  }, [demoraPorItem, opciones]);

  return {
    admiteFechaDiferida,
    entregaPendiente,
    fechaAlEmitir,
    entregasRevision,
    fechaNuevaOT,
  };
}
