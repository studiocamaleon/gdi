"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { CalendarClock, ChevronDown } from "lucide-react";
import { ActionButton } from "@/components/design-system/action-button";
import { fechaHoraEta } from "@/lib/eta-fechas";
import type { EntradaEscenarios, ProductoEscenario, RespuestaEscenarios } from "@/lib/escenarios-ot";
import { ComparacionEscenarios } from "./comparacion-escenarios-ot";
import type { TallerPrevisto } from "@/lib/produccion-prevista";
import { claveFechaEnZona } from "@/lib/zona";
import s from "./planificacion-avanzada-ot.module.css";

type Props = {
  taller: TallerPrevisto;
  productos: ProductoEscenario[];
  verDetalle: boolean;
  calculando: boolean;
  leerPlan: (id: string) => Promise<ProductoEscenario["secuencia"]>;
  onProducto: (id: string) => void;
};

type Estado = {
  clave: string;
  instante: number;
  zona: string;
  noLaborables: Set<string>;
  respuesta?: RespuestaEscenarios;
  producto?: string;
  reintento: boolean;
};

export function PlanificacionAvanzadaOT({
  taller,
  productos,
  leerPlan,
  verDetalle,
  calculando,
  onProducto,
}: Props) {
  const [abierto, abrir] = useState(false);
  const [desde, fecha] = useState("");
  const [priorizar, elegir] = useState("");
  const [objetivo, fijarObjetivo] = useState("");
  const [estado, guardar] = useState<Estado>();
  const cancelar = useRef<(() => void) | null>(null);
  const elegido =
    priorizar === "toda" || productos.some((p) => p.receta.id === priorizar) ? priorizar : "";
  // Las fechas automáticas pueden cambiar en cada renovación. La comparación
  // anterior retiene sus fechas, siempre que no se haya editado la orden.
  const entradasClave = abierto
    ? productos.map(({ fecha, sugerida, ...p }) => ({
        ...p,
        fecha: sugerida ? undefined : fecha || undefined,
      }))
    : [];
  const clave = abierto ? JSON.stringify([entradasClave, verDetalle, desde, elegido]) : "";
  // Si se edita y luego se deshace, no reactivar un cálculo ya cancelado.
  if (estado && estado.clave !== clave) guardar(undefined);
  const instante = +taller.ahora;
  const vigente = estado?.clave === clave && abierto && estado.instante === instante;
  const anterior =
    estado?.clave === clave && !vigente && !!estado.respuesta && "resultado" in estado.respuesta;
  const esperando = vigente && !estado.respuesta;
  const respuesta = vigente || anterior ? estado?.respuesta : undefined;
  useEffect(() => () => cancelar.current?.(), [clave, instante]);

  // Al volver de Planificación puede renovarse la cola justo al comparar.
  // Repetir una sola vez, nunca ante una edición o un resultado ya mostrado.
  const interrumpido =
    abierto && estado?.clave === clave && !vigente && !estado.respuesta && !estado.reintento;
  const reintentar = useEffectEvent(() => void ejecutar(true));
  useEffect(() => {
    if (interrumpido && !calculando) reintentar();
  }, [interrumpido, calculando]);

  async function ejecutar(reintento = false) {
    cancelar.current?.();
    const calculo = {
      clave,
      instante,
      zona: taller.zona,
      noLaborables: new Set(taller.noLaborables),
      reintento,
    };
    guardar(calculo);
    let activo = true,
      worker: Worker | undefined;
    const detener = () => {
      if (!activo) return;
      activo = false;
      worker?.terminate();
      clearTimeout(timer);
    };
    const finalizar = (respuesta: RespuestaEscenarios, producto?: string) => {
      if (!activo) return;
      detener();
      guardar({ ...calculo, respuesta, producto });
    };
    const timer = setTimeout(
      () =>
        finalizar({
          error: "La comparación tardó demasiado. Volvé a intentarlo con la carga actualizada.",
        }),
      45000,
    );
    cancelar.current = detener;
    try {
      const entradas = [];
      for (const p of productos) {
        if (!activo) return;
        if (!p.receta.pasos.length || p.receta.motivoSinEstimar) {
          finalizar(
            {
              error: p.nombre + " · " + (p.receta.motivoSinEstimar || "Revisá la ruta de producción."),
            },
            p.receta.id,
          );
          return;
        }
        if (!p.distribucion) {
          entradas.push(p);
          continue;
        }
        try {
          const secuencia = await leerPlan(p.receta.id);
          if (!secuencia)
            throw new Error(
              "Revisá la alternativa en Distribuir entregas. Las reprogramaciones se comparan allí.",
            );
          entradas.push({ ...p, secuencia });
        } catch (e) {
          finalizar(
            { error: p.nombre + " · " + (e instanceof Error ? e.message : "Revisá la distribución.") },
            p.receta.id,
          );
          return;
        }
      }
      if (!activo) return;
      worker = new Worker(new URL("../../hooks/escenarios-ot.worker.ts", import.meta.url));
      worker.onmessage = ({ data }: MessageEvent<RespuestaEscenarios>) => finalizar(data);
      worker.onerror = () =>
        finalizar({ error: "No se pudo completar la simulación. Volvé a intentarlo." });
      worker.postMessage({
        taller,
        productos: entradas,
        desde,
        priorizar: elegido === "toda" ? undefined : elegido,
        compararProductos: !elegido,
        verDetalle,
      } satisfies EntradaEscenarios);
    } catch {
      finalizar({
        error: "No se pudo iniciar la simulación. Actualizá la página y volvé a intentarlo.",
      });
    }
  }

  return (
    <section className={s.panel} aria-label="Planificación avanzada">
      <button
        className={s.titulo}
        aria-expanded={abierto}
        type="button"
        onClick={() => {
          guardar(undefined);
          abrir(!abierto);
        }}
      >
        <CalendarClock size={18} />
        <span>Planificación avanzada</span>
        <ChevronDown size={16} />
      </button>
      <p className={s.nota}>
        Compará fechas y prioridades sin reservar recursos ni modificar otras órdenes.
      </p>
      {abierto && (
        <>
          <div className={s.controles}>
            <label>
              Simular desde
              <input
                type="date"
                min={claveFechaEnZona(taller.ahora, taller.zona)}
                value={desde}
                onChange={(e) => {
                  guardar(undefined);
                  fecha(e.target.value);
                }}
              />
            </label>
            <label>
              Entrega objetivo (opcional)
              <input type="date" value={objetivo} onChange={(e) => fijarObjetivo(e.target.value)} />
            </label>
            {productos.length > 1 && (
              <label>
                Comparar prioridades
                <select
                  value={elegido}
                  onChange={(e) => {
                    guardar(undefined);
                    elegir(e.target.value);
                  }}
                >
                  <option value="">Todas las alternativas</option>
                  <option value="toda">Toda la orden</option>
                  {productos.map((p, i) => (
                    <option key={p.receta.id} value={p.receta.id}>
                      {i + 1} · {p.nombre}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <ActionButton
              type="button"
              isDisabled={calculando || esperando}
              onPress={() => void ejecutar()}
            >
              {esperando ? "Simulando…" : "Comparar escenarios"}
            </ActionButton>
          </div>
          <p className={s.nota}>
            Sin inicio se simula desde ahora. El objetivo solo cambia la recomendación. Se respetan los
            trabajos en curso y las reservas.
          </p>
          {anterior && (
            <p role="status" className={s.alerta}>
              Comparación desactualizada. Cambió la carga o el reloj del taller. Volvé a comparar para
              obtener una recomendación vigente.
            </p>
          )}
          {interrumpido && (
            <p role="status">Actualizando la simulación con la nueva carga del taller…</p>
          )}
          {estado && !vigente && !anterior && !interrumpido && (
            <p role="status">Actualizá la comparación con los datos actuales.</p>
          )}
          {estado && respuesta && "resultado" in respuesta && (
            <p className={s.nota}>
              Cálculo del taller ·{" "}
              {fechaHoraEta(new Date(estado.instante), { zona: estado.zona, ahora: taller.ahora })}
            </p>
          )}
          {respuesta &&
            ("error" in respuesta ? (
              <div role="alert" className={s.alerta}>
                {respuesta.error}{" "}
                {estado?.producto && (
                  <button className={s.link} type="button" onClick={() => onProducto(estado.producto!)}>
                    Revisar producto
                  </button>
                )}
              </div>
            ) : (
              <ComparacionEscenarios
                key={estado!.instante + "-" + objetivo}
                vencida={anterior}
                objetivo={objetivo}
                escenarios={respuesta.resultado}
                productos={productos}
                taller={{
                  ahora: new Date(estado!.instante),
                  zona: estado!.zona,
                  noLaborables: estado!.noLaborables,
                }}
                verDetalle={verDetalle}
                onProducto={onProducto}
              />
            ))}
        </>
      )}
    </section>
  );
}
