"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarClock, ChevronDown } from "lucide-react";
import { ActionButton } from "@/components/design-system/action-button";
import { fechaHoraEta } from "@/lib/eta-fechas";
import type {
  EntradaEscenarios,
  EscenarioOT,
  ProductoEscenario,
  RespuestaEscenarios,
  Impacto,
} from "@/lib/escenarios-ot";
import { formatFechaOrden } from "@/lib/ordenes-trabajo";
import { duracionTaller, type TallerPrevisto } from "@/lib/produccion-prevista";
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

const titulos = { normal: "Prioridad normal", urgente: "Con prioridad", cola: "Al final de la cola" };
const cambios: Record<Impacto["cambio"], string> = {
  atraso: "Nuevo atraso",
  "ya-tarde": "Ya se atrasaba",
  "pierde-margen": "Pierde margen",
  "mas-tarde": "Termina más tarde",
  "sin-fecha": "Sin fecha acordada",
};

function Comparacion({
  escenarios,
  taller,
  productos,
  onProducto,
  verDetalle,
}: Pick<Props, "taller" | "productos" | "onProducto" | "verDetalle"> & { escenarios: EscenarioOT[] }) {
  const [indice, seleccionar] = useState(0);
  const actual = escenarios[indice];
  const { impacto, cuello } = actual;
  const nombre = (id: string) => productos.find((p) => p.receta.id === id)?.nombre;
  const base = escenarios[0].fin;
  return (
    <>
      <div className={s.opciones} role="group" aria-label="Comparar prioridades">
        {escenarios.map((esc, i) => {
          const delta = base && esc.fin ? Math.round((+esc.fin - +base) / 60000) : null;
          return (
            <button
              key={esc.tipo}
              type="button"
              aria-pressed={indice === i}
              onClick={() => seleccionar(i)}
            >
              <span>{titulos[esc.tipo]}</span>
              <strong>{esc.fecha ? formatFechaOrden(esc.fecha) : "Sin fecha completa"}</strong>
              <small>{esc.fin ? "Fin " + fechaHoraEta(esc.fin, taller) : "Revisá los pasos"}</small>
              {delta !== null && i !== 0 && (
                <small>
                  {delta
                    ? duracionTaller(Math.abs(delta)) + (delta < 0 ? " antes" : " después")
                    : "Mismo fin que en normal"}
                </small>
              )}
              <span>OT con demoras · {esc.impacto.ordenes}</span>
              {!!esc.impacto.atrasos && <b>Nuevos atrasos en otras OT · {esc.impacto.atrasos}</b>}
              {!!esc.vencidas && <b>Entregas fuera de fecha en esta OT · {esc.vencidas}</b>}
            </button>
          );
        })}
      </div>
      <p className={s.nota}>
        La fecha destacada incluye el margen de cada producto. Los tiempos entre fechas incluyen las
        horas fuera del turno.
      </p>
      {(actual.condicional || !!impacto.sinComparar || !actual.fin) && (
        <p className={s.alerta} role="status">
          Estimación parcial. Revisá los bloqueos, horarios y recursos antes de prometer fechas.
          {!!impacto.sinComparar &&
            ` Hay ${impacto.sinComparar} entregas del taller sin comparación completa.`}
          {!actual.fin && " El impacto podría ser mayor porque falta programar parte de la nueva OT."}
        </p>
      )}
      {cuello ? (
        <p className={s.alerta}>
          <strong>Cuello de botella probable · {cuello.estacion || cuello.paso}</strong>
          <br />
          {nombre(cuello.id)} · {cuello.paso} espera {duracionTaller(cuello.esperaMin)} adicionales. Con
          la carga actual, la orden termina {duracionTaller(cuello.diferenciaMin)} más tarde que con el
          taller libre.
        </p>
      ) : actual.tipo === "cola" || actual.esperaElegida ? (
        <p>
          Se espera a que los recursos se liberen según la agenda actual. La prioridad conserva las
          esperas del plan elegido.
        </p>
      ) : (
        <p>No se identificó una espera de la cola que explique por sí sola el fin de la orden.</p>
      )}
      <h3>Entregas de esta orden</h3>
      <div className={s.tabla}>
        <table>
          <thead>
            <tr>
              <th>Producto y lote</th>
              <th>Fin estimado</th>
              <th>Con margen</th>
              <th>Fecha en la OT</th>
              <th>Situación</th>
            </tr>
          </thead>
          <tbody>
            {actual.filas.map((f) => (
              <tr key={JSON.stringify([f.id, f.lote])}>
                <td>
                  <button className={s.link} type="button" onClick={() => onProducto(f.id)}>
                    {nombre(f.id)}
                  </button>
                  {f.lote && (
                    <small>
                      {f.lote} · {f.cantidad.toLocaleString("es-AR")} u.
                    </small>
                  )}
                </td>
                <td>
                  {f.etiqueta}
                  {f.motivo && <small>{f.motivo}</small>}
                </td>
                <td>
                  {formatFechaOrden(f.fechaSugerida)}
                  <small>{f.margenEtiqueta}</small>
                </td>
                <td>{formatFechaOrden(f.fecha ?? null)}</td>
                <td>
                  {f.sinFecha ? (
                    "Revisar"
                  ) : !f.fecha ? (
                    "Sin fecha"
                  ) : f.nivel === "tarde" ? (
                    <b>Fuera de fecha</b>
                  ) : f.nivel === "sin-margen" ? (
                    <b>Margen insuficiente</b>
                  ) : f.aprox ? (
                    "A confirmar"
                  ) : (
                    "En fecha"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <h3>Impacto sobre otras órdenes</h3>
      <p>
        Comparación con el taller sin esta OT · Pasos demorados {impacto.desplazados} · OT con algún
        producto o lote demorado {impacto.ordenes} · Nuevos atrasos de entrega {impacto.atrasos} ·
        Entregas que pierden margen {impacto.pierdenMargen}
      </p>
      {verDetalle && impacto.detalle.length > 0 && (
        <div className={s.tabla}>
          <table>
            <thead>
              <tr>
                <th>OT</th>
                <th>Fin actual</th>
                <th>Fin simulado</th>
                <th>Demora</th>
                <th>Entrega</th>
                <th>Efecto</th>
              </tr>
            </thead>
            <tbody>
              {impacto.detalle.map((d, i) => (
                <tr key={i}>
                  <td>{d.numero}</td>
                  <td>{fechaHoraEta(d.antes, taller)}</td>
                  <td>{fechaHoraEta(d.despues, taller)}</td>
                  <td>{duracionTaller(d.demoraMin)}</td>
                  <td>{formatFechaOrden(d.entrega)}</td>
                  <td>{cambios[d.cambio]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

type Estado = { clave: string; respuesta?: RespuestaEscenarios; producto?: string };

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
  const [estado, guardar] = useState<Estado>();
  const cancelar = useRef<(() => void) | null>(null);
  const elegido = productos.some((p) => p.receta.id === priorizar) ? priorizar : "";
  const clave = abierto ? JSON.stringify([taller.ahora, productos, verDetalle, desde, elegido]) : "";
  const vigente = estado?.clave === clave && abierto;
  const esperando = vigente && !estado.respuesta;
  const respuesta = vigente ? estado.respuesta : undefined;
  useEffect(() => () => cancelar.current?.(), [clave]);

  async function ejecutar() {
    cancelar.current?.();
    guardar({ clave });
    let activo = true,
      worker: Worker | undefined;
    const detener = () => {
      activo = false;
      worker?.terminate();
      clearTimeout(timer);
    };
    const finalizar = (respuesta: RespuestaEscenarios, producto?: string) => {
      if (!activo) return;
      detener();
      guardar({ clave, respuesta, producto });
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
        priorizar: elegido,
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
            {productos.length > 1 && (
              <label>
                Dar prioridad a
                <select
                  value={elegido}
                  onChange={(e) => {
                    guardar(undefined);
                    elegir(e.target.value);
                  }}
                >
                  <option value="">Toda la orden</option>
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
            Sin fecha de inicio se simula desde ahora. La prioridad desempata trabajos listos para el
            mismo turno y respeta los pasos en curso y las reservas.
          </p>
          {estado && !vigente && <p role="status">Actualizá la comparación con los datos actuales.</p>}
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
              <Comparacion
                escenarios={respuesta.resultado}
                productos={productos}
                taller={taller}
                verDetalle={verDetalle}
                onProducto={onProducto}
              />
            ))}
        </>
      )}
    </section>
  );
}
