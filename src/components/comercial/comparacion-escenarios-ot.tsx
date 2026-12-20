"use client";

import { useState } from "react";
import { ArrowUpRight, ChevronDown, GitBranch, Lightbulb, TriangleAlert } from "lucide-react";
import { claveFechaEnZona } from "@/lib/zona";
import { fechaHoraEta } from "@/lib/eta-fechas";
import type { EscenarioOT, Impacto, ProductoEscenario } from "@/lib/escenarios-ot";
import {
  agruparImpacto,
  recomendarEscenario,
  tiempoTranscurrido,
} from "@/lib/recomendacion-escenarios";
import { formatFechaOrden } from "@/lib/ordenes-trabajo";
import s from "./planificacion-avanzada-ot.module.css";

type Reloj = { zona: string; ahora: Date; noLaborables: Set<string> };
type Props = {
  escenarios: EscenarioOT[];
  productos: ProductoEscenario[];
  taller: Reloj;
  verDetalle: boolean;
  objetivo: string;
  vencida: boolean;
  onProducto: (id: string) => void;
};

const cambios: Record<Impacto["cambio"], string> = {
  atraso: "Nuevo atraso",
  "ya-tarde": "Ya se atrasaba",
  "pierde-margen": "Pierde margen",
  "mas-tarde": "Termina más tarde",
  "sin-fecha": "Sin fecha acordada",
};

function PasoPlan({ id, etiqueta }: { id: string; etiqueta: string }) {
  return (
    <a
      className={s.link}
      href={"/produccion/planificacion?paso=" + encodeURIComponent(id)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={"Ver " + etiqueta + " en Planificación, nueva pestaña"}
    >
      Ver paso <ArrowUpRight size={13} />
    </a>
  );
}

function Diagnostico({
  actual,
  onProducto,
  verDetalle,
}: { actual: EscenarioOT } & Pick<Props, "onProducto" | "verDetalle">) {
  const cantidad = actual.avisos.reduce((n, a) => n + a.cantidad, 0);
  if (!actual.condicional && !cantidad && actual.fin && !actual.impacto.sinComparar) return null;
  return (
    <details className={s.diagnostico}>
      <summary>
        <TriangleAlert size={15} />
        <strong>Estimación parcial</strong>
        <span>
          {cantidad
            ? cantidad + (cantidad === 1 ? " aviso" : " avisos")
            : "Revisá los recursos y horarios"}
        </span>
        <span className={s.revisar}>
          Ver diagnóstico <ChevronDown size={14} />
        </span>
      </summary>
      <div>
        <p>
          Revisá estas condiciones antes de confirmar una entrega. El motor puede haber usado supuestos
          para calcular los horarios.
        </p>
        {!!actual.impacto.sinComparar && (
          <p>Entregas de otras órdenes sin comparación completa · {actual.impacto.sinComparar}</p>
        )}
        {!actual.fin && <p>Falta programar parte de esta orden. El impacto real puede ser mayor.</p>}
        {actual.avisos.map((a, i) => (
          <div className={s.aviso} key={i}>
            <div>
              <strong>
                {a.productoId ? "Esta orden" : verDetalle && a.numero ? a.numero : "Taller"}
                {a.paso && " · " + a.paso} · {a.motivo}
                {a.cantidad > 1 && " × " + a.cantidad}
              </strong>
              <p>{a.accion}</p>
            </div>
            {a.productoId ? (
              <button className={s.link} type="button" onClick={() => onProducto(a.productoId!)}>
                Revisar producto
              </button>
            ) : (
              verDetalle &&
              a.pasoId && <PasoPlan id={a.pasoId} etiqueta={(a.paso ?? "paso") + " de " + a.numero} />
            )}
          </div>
        ))}
      </div>
    </details>
  );
}

function ImpactoOrdenes({
  impacto,
  taller,
  verDetalle,
}: { impacto: EscenarioOT["impacto"] } & Pick<Props, "taller" | "verDetalle">) {
  const grupos = verDetalle ? agruparImpacto(impacto.detalle) : [];
  return (
    <>
      <div className={s.encabezado}>
        <h3>Impacto sobre otras órdenes</h3>
        <small>Frente al taller sin esta OT</small>
      </div>
      <div className={s.kpis}>
        <div>
          <span>OT con demoras</span>
          <strong>{impacto.ordenes}</strong>
        </div>
        <div>
          <span>Pasos demorados</span>
          <strong>{impacto.desplazados}</strong>
        </div>
        <div>
          <span>Nuevos atrasos</span>
          <strong>{impacto.atrasos}</strong>
        </div>
        <div>
          <span>Entregas que pierden margen</span>
          <strong>{impacto.pierdenMargen}</strong>
        </div>
      </div>
      {impacto.yaTarde > 0 && (
        <p className={s.nota}>
          Entregas que ya estaban fuera de fecha y se demoran más · {impacto.yaTarde}
        </p>
      )}
      {grupos.length > 0 && (
        <div className={s.grupos}>
          {grupos.map((g) => (
            <details key={g.numero}>
              <summary>
                <ChevronDown size={15} />
                <strong>{g.numero}</strong>
                <span>
                  {g.productos.length} {g.productos.length === 1 ? "entrega" : "entregas"}
                </span>
                <span>
                  Máxima demora <strong>{tiempoTranscurrido(g.mayorDemora)}</strong>
                </span>
                <span
                  className={
                    g.cambio === "atraso"
                      ? s.rojo
                      : g.cambio === "ya-tarde" || g.cambio === "pierde-margen"
                        ? s.ambar
                        : s.gris
                  }
                >
                  {cambios[g.cambio]}
                </span>
              </summary>
              <div className={s.tabla}>
                <table aria-label={"Entregas demoradas de " + g.numero}>
                  <thead>
                    <tr>
                      <th>Producto y lote</th>
                      <th>Fin actual</th>
                      <th>Fin simulado</th>
                      <th>Demora</th>
                      <th>Entrega</th>
                      <th>Efecto</th>
                      <th>Paso afectado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.productos.map((d, i) => (
                      <tr key={i}>
                        <td>
                          <span className={s.producto}>{d.producto}</span>
                          {d.lote && <strong>{d.lote}</strong>}
                        </td>
                        <td>{fechaHoraEta(d.antes, taller)}</td>
                        <td>{fechaHoraEta(d.despues, taller)}</td>
                        <td>{tiempoTranscurrido(d.demoraMin)}</td>
                        <td>{formatFechaOrden(d.entrega)}</td>
                        <td>{cambios[d.cambio]}</td>
                        <td>
                          {d.pasoId ? (
                            <PasoPlan id={d.pasoId} etiqueta={"operación de " + g.numero} />
                          ) : (
                            "—"
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ))}
        </div>
      )}
    </>
  );
}

export function ComparacionEscenarios({
  escenarios,
  productos,
  taller,
  verDetalle,
  onProducto,
  objetivo,
  vencida,
}: Props) {
  const rec = vencida ? null : recomendarEscenario(escenarios, objetivo);
  // Mantener la opción abierta cuando vence la comparación, incluso si
  // se había seleccionado automáticamente por ser la recomendada.
  const [elegido, seleccionar] = useState(rec?.indice ?? 0);
  const actual = escenarios[elegido] ?? escenarios[0];
  const { cuello } = actual;
  const nombre = (id: string) => productos.find((p) => p.receta.id === id)?.nombre;
  const titulo = (e: EscenarioOT) =>
    e.tipo === "normal"
      ? "Prioridad normal"
      : e.tipo === "cola"
        ? "Al final de la cola"
        : e.preferido
          ? "Priorizar " +
            (productos.findIndex((p) => p.receta.id === e.preferido) + 1) +
            " · " +
            nombre(e.preferido)
          : productos.length > 1
            ? "Priorizar toda la orden"
            : "Con prioridad";
  const base = escenarios[0];
  const sugerido = rec && escenarios[rec.indice];
  const inicio = claveFechaEnZona(taller.ahora, taller.zona);
  const hasta = escenarios
    .map((e) => e.fecha || "")
    .sort()
    .at(-1);
  const excepciones = [...taller.noLaborables].filter((d) => d >= inicio && hasta && d <= hasta).sort();
  function estado(e: EscenarioOT) {
    if (!e.fin || !e.fecha) return [s.rojo, "Incompleta"];
    if (e.vencidas) return [s.rojo, "Fuera de fecha"];
    if (objetivo && e.fecha > objetivo) return [s.rojo, "Supera el objetivo"];
    if (e.impacto.atrasos) return [s.rojo, "Nuevos atrasos"];
    if (e.sinMargen) return [s.ambar, "Margen insuficiente"];
    if (e.impacto.pierdenMargen) return [s.ambar, "Reduce margen"];
    if (objetivo) return [s.gris, "Cumple el objetivo"];
    if (e.filas.some((f) => f.sugerida && f.nivel !== "ok")) return [s.ambar, "Supera la sugerencia"];
    if (e.filas.some((f) => f.fecha && !f.sugerida)) return [s.gris, "En fecha"];
    return [s.gris, "Sin fecha fijada"];
  }
  return (
    <>
      {rec && sugerido ? (
        <div className={s.sugerencia}>
          <Lightbulb size={19} />
          <div>
            <strong>
              {rec.provisional ? "Recomendación provisional" : "Recomendación"} · {titulo(sugerido)}
            </strong>
            <p>
              Entrega con margen el {formatFechaOrden(sugerido.fecha ?? null)}.{" "}
              {sugerido.impacto.ordenes === 0
                ? "Sin demoras previstas en otras OT"
                : sugerido.impacto.ordenes === 1
                  ? "Se demoraría 1 OT"
                  : "Se demorarían " + sugerido.impacto.ordenes + " OT"}
              {rec.indice !== 0 &&
                rec.diferenciaOT !== 0 &&
                ` (${Math.abs(rec.diferenciaOT)} ${rec.diferenciaOT > 0 ? "más" : "menos"} que con prioridad normal)`}
              . {sugerido.condicional && "Revisá el diagnóstico antes de confirmar la fecha."}
              {rec.indice === 0 &&
                escenarios.slice(1).every((e) => !e.fecha || e.fecha >= sugerido.fecha!) &&
                " Dar prioridad no adelanta el día de entrega."}
            </p>
            {!rec.cumple && (
              <p>
                {rec.algunaCumple
                  ? "Llegar al objetivo pondría en riesgo otras fechas fijadas."
                  : "Ninguna opción comparable llega al objetivo con margen."}
              </p>
            )}
            {!!sugerido.impacto.atrasos && (
              <p>Nuevos atrasos en otras OT · {sugerido.impacto.atrasos}</p>
            )}
            <details>
              <summary>Cómo se elige</summary>
              <p>
                Primero se evitan nuevos atrasos en el taller y en las entregas fijadas. Luego se busca
                cumplir el objetivo ({formatFechaOrden(rec.limite)}
                {!objetivo && ", fecha normal con margen"}), conservar los márgenes y demorar la menor
                cantidad de OT. En igualdad de condiciones se prefiere la entrega más temprana.
              </p>
            </details>
          </div>
        </div>
      ) : (
        !vencida && (
          <p className={s.alerta}>
            Faltan datos para recomendar una opción. Revisá el diagnóstico antes de decidir.
          </p>
        )
      )}
      <div className={s.opciones} role="group" aria-label="Comparar prioridades">
        {escenarios.map((e, i) => {
          const delta = base.fin && e.fin ? Math.round((+e.fin - +base.fin) / 60000) : null;
          const [tono, situacion] = estado(e);
          return (
            <button
              type="button"
              key={e.tipo + (e.preferido ?? "")}
              aria-pressed={elegido === i}
              onClick={() => seleccionar(i)}
            >
              <span className={s.nombre}>
                {titulo(e)}
                {rec?.indice === i && <Lightbulb aria-label="Sugerencia" size={16} />}
              </span>
              <strong>{e.fecha ? formatFechaOrden(e.fecha) : "Sin fecha"}</strong>
              <small>{e.fin ? "Fin " + fechaHoraEta(e.fin, taller) : "Revisá los pasos"}</small>
              <small>
                {!i
                  ? "Referencia"
                  : delta === null
                    ? "Sin comparación"
                    : delta
                      ? tiempoTranscurrido(Math.abs(delta)) + (delta < 0 ? " antes" : " después")
                      : "Mismo fin que en normal"}
              </small>
              <span className={s.afectadas}>OT con demoras · {e.impacto.ordenes}</span>
              <span className={tono}>{situacion}</span>
              {!!e.impacto.atrasos && <small>Nuevos atrasos · {e.impacto.atrasos}</small>}
              {!!e.impacto.yaTarde && (
                <small>Entregas ya atrasadas que se demoran más · {e.impacto.yaTarde}</small>
              )}
            </button>
          );
        })}
      </div>
      <p className={s.nota}>
        Seleccioná una opción para ver el detalle. Las fechas incluyen el margen de entrega. Las
        diferencias incluyen noches y días sin actividad.
      </p>
      {hasta && (
        <details className={s.nota}>
          <summary>Calendario considerado hasta el {formatFechaOrden(hasta)}</summary>
          <p>
            Se respetan los turnos de cada estación.{" "}
            {excepciones.length
              ? "Días no laborables adicionales registrados · " +
                excepciones.map((d) => formatFechaOrden(d)).join(", ") +
                "."
              : "No hay días no laborables adicionales registrados en este período."}{" "}
            Si hay feriados o cierres especiales, verificá que estén cargados antes de confirmar.
          </p>
        </details>
      )}
      <Diagnostico actual={actual} onProducto={onProducto} verDetalle={verDetalle} />
      {cuello ? (
        <div className={s.cuello}>
          <GitBranch size={15} />
          <p>
            <strong>Cuello de botella probable · {cuello.estacion || cuello.paso}</strong>
            <br />
            {nombre(cuello.id)} · {cuello.paso} espera {tiempoTranscurrido(cuello.esperaMin)}{" "}
            adicionales. La orden termina {tiempoTranscurrido(cuello.diferenciaMin)} más tarde que con
            el taller libre.
          </p>
        </div>
      ) : (
        (actual.tipo === "cola" || actual.esperaElegida) && (
          <p className={s.nota}>
            La alternativa espera a que se liberen los recursos de la agenda actual.
          </p>
        )
      )}
      <div className={s.encabezado}>
        <h3>Entregas de esta orden</h3>
        <small>{titulo(actual)}</small>
      </div>
      <div className={s.tabla}>
        <table>
          <thead>
            <tr>
              <th>Producto y lote</th>
              <th>Fin estimado</th>
              <th>Con margen</th>
              <th>Fecha fijada</th>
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
                <td>
                  {f.sugerida || !f.fecha ? "Por confirmar" : formatFechaOrden(f.fecha)}
                  {f.sugerida && f.fecha && (
                    <small>Referencia sugerida · {formatFechaOrden(f.fecha)}</small>
                  )}
                </td>
                <td>
                  {f.sinFecha ? (
                    "Revisar"
                  ) : !f.fecha ? (
                    "Sin fecha"
                  ) : f.sugerida && f.nivel !== "ok" ? (
                    <span className={s.ambar}>Supera la sugerencia</span>
                  ) : f.nivel === "tarde" ? (
                    <span className={s.rojo}>Fuera de fecha</span>
                  ) : f.nivel === "sin-margen" ? (
                    <span className={s.ambar}>Margen insuficiente</span>
                  ) : f.sugerida ? (
                    "Sin compromiso"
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
      <ImpactoOrdenes key={elegido} impacto={actual.impacto} taller={taller} verDetalle={verDetalle} />
    </>
  );
}
