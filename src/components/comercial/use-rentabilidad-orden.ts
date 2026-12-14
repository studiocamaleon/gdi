"use client";
import { useEffect, useMemo, useState } from "react";
import { usePuede } from "@/components/navigation/permisos-provider";
import { useCapacidad } from "@/components/navigation/capacidades-provider";
import { useConfigRegional } from "@/components/navigation/config-regional-provider";
import { apiRequest } from "@/lib/api";
import { actualizarPanelUmbrales } from "@/lib/panel-api";
import { MARGEN_ALERTA_PCT, type CostosOrdenConsolidado } from "@/lib/costos-orden";
import { analizarRentabilidad } from "@/lib/rentabilidad-orden";
import { vistasMateriales, type FuenteMaterial } from "@/lib/aprovechamiento-orden";
import type { EconomiaMateriales } from "@/lib/economia-aprovechamiento";
import type { MaterialesCotizados } from "@/lib/prevision-materiales";
import type { PropuestaItem } from "@/lib/propuestas";
import { placementAreaMm2 } from "@/components/nesting/nesting-canvas";

type Entrada = {
  empresa?: string;
  items: PropuestaItem[];
  totales: CostosOrdenConsolidado | null;
  canje: boolean;
  materiales?: MaterialesCotizados;
  fuentes: (i: PropuestaItem) => FuenteMaterial[];
  entregas: { id: string; primeraParcial?: string }[];
};
function valido(n: number) {
  return Number.isInteger(n) && n >= 0 && n <= 100;
}

export function useRentabilidadOrden({
  empresa,
  items,
  totales,
  canje,
  materiales,
  fuentes,
  entregas,
}: Entrada) {
  const { moneda, redondeoPrecio } = useConfigRegional();
  const decimales = redondeoPrecio === "entero" ? 0 : moneda.decimales;
  const panel = useCapacidad("reportes_produccion");
  const edicion = usePuede("reportes.resumen.ver");
  const permitido = usePuede("finanzas.ver_margenes");
  const activo = permitido && !!totales && items.length > 0;
  const [referencia, setReferencia] = useState<{ empresa?: string; valor: number | null }>();
  const vigente = activo && referencia?.empresa === empresa ? referencia : undefined;
  const objetivo = vigente?.valor ?? MARGEN_ALERTA_PCT;
  useEffect(() => {
    if (!activo) return;
    const controller = new AbortController();
    void apiRequest<{ margenPctMin: number }>("/cotizaciones/margen-objetivo", {
      signal: controller.signal,
    })
      .then((r) => {
        if (!controller.signal.aborted)
          setReferencia({ empresa, valor: valido(r.margenPctMin) ? r.margenPctMin : null });
      })
      .catch(() => {
        if (!controller.signal.aborted) setReferencia({ empresa, valor: null });
      });
    return () => controller.abort();
  }, [activo, empresa]);

  const guardar =
    activo && edicion && panel && vigente && vigente.valor !== null
      ? async (valor: number) => {
          if (!valido(valor)) throw Error("Ingresá un porcentaje entero entre 0 y 100.");
          const respuesta = await actualizarPanelUmbrales({ margenPctMin: valor });
          if (respuesta.margenPctMin !== valor)
            throw Error("No se pudo confirmar el objetivo de la empresa.");
          setReferencia({ empresa, valor });
        }
      : undefined;

  const datos = useMemo(
    () => (activo && totales ? analizarRentabilidad(items, totales, objetivo, canje) : null),
    [activo, items, totales, objetivo, canje],
  );
  // Conservar únicamente el cálculo de esta versión del borrador. Una edición
  // de cantidades o de entregas invalida el ahorro anterior de inmediato.
  const distribuidas = JSON.stringify(entregas.filter((e) => e.primeraParcial).map((e) => e.id));
  const origen = useMemo(
    () => (activo && materiales ? { items, fuentes, materiales, distribuidas, decimales } : null),
    [activo, items, fuentes, materiales, distribuidas, decimales],
  );
  const [resultado, setResultado] = useState<{
    origen: typeof origen;
    valor: EconomiaMateriales | null;
  }>();
  useEffect(() => {
    if (!origen) return;
    let vivo = true;
    const timer = setTimeout(async () => {
      try {
        const vistas = vistasMateriales(origen.items, origen.fuentes, origen.materiales);
        if (!vistas.length) {
          setResultado({ origen, valor: null });
          return;
        }
        const { economiaAprovechamiento } = await import("@/lib/economia-aprovechamiento");
        if (vivo)
          setResultado({
            origen,
            valor: economiaAprovechamiento(
              vistas,
              placementAreaMm2,
              origen.decimales,
              new Set<string>(JSON.parse(origen.distribuidas)),
            ),
          });
      } catch {
        if (vivo) setResultado({ origen, valor: null });
      }
    }, 250);
    return () => {
      vivo = false;
      clearTimeout(timer);
    };
  }, [origen]);
  return {
    datos,
    objetivo,
    guardar,
    referencia: !vigente ? "cargando" : vigente.valor === null ? "local" : "empresa",
    economia: origen && resultado?.origen === origen ? resultado.valor : null,
  };
}
export type RevisionRentabilidad = ReturnType<typeof useRentabilidadOrden>;
