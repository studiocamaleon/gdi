"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Boxes,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Clock3,
  Factory,
  GitBranch,
  Layers3,
  List,
  Package,
  Truck,
  Users,
  Workflow,
} from "lucide-react";
import { ActionButton } from "@/components/design-system/action-button";
import { SegmentedControl } from "@/components/design-system/choice-controls";
import { NotaProduccion } from "@/components/produccion/nota-produccion";
import { formatFechaOrden } from "@/lib/ordenes-trabajo";
import { tiempoTranscurrido } from "@/lib/recomendacion-escenarios";
import { formatUnidad } from "@/lib/propuestas";
import {
  contarCola,
  duracionTaller,
  type PasoPrevisto,
  type ProduccionPrevista,
  type TallerPrevisto,
} from "@/lib/produccion-prevista";
import ruta from "@/components/productos-servicios/ruta-workflow-editor.module.css";
import s from "./produccion-prevista.module.css";

type Entrega = { id: string; fecha?: string; sugerida?: boolean; plazo?: "ok" | "tarde" | "sin-margen" };
type Producto = ProduccionPrevista["productos"][number];
type Formato = (d: Date) => string;
type Props = {
  plan: ProduccionPrevista;
  taller: TallerPrevisto | null;
  conEta: boolean;
  calculando: boolean;
  errorTaller: boolean;
  fin?: string;
  entregas: Entrega[];
  distribuidos: string[];
  listos: string[];
  onProducto: (id?: string) => void;
  planificacion?: ReactNode;
  children?: ReactNode;
};

function Duracion({ paso }: { paso: PasoPrevisto }) {
  if (paso.externo)
    return paso.plazo == null
      ? "Plazo por confirmar"
      : `${paso.plazo} ${paso.plazo === 1 ? "día hábil" : "días hábiles"}`;
  if (paso.material) return paso.detalle.compartido ? "Tiempo incluido en la operación compartida" : "Sin tiempo de taller";
  if (paso.minutos == null) return "Sin duración";
  return (
    duracionTaller(paso.minutos) +
    (paso.historico ? " · Mediana histórica" : paso.detalle.manual ? " · Manual" : "")
  );
}

function Desglose({ paso }: { paso: PasoPrevisto }) {
  const fases = paso.horario?.fases;
  const tiempos = paso.detalle.tiempos;
  if (paso.externo || paso.material) return null;
  const atencion = fases
    ? [
        { nombre: "Atención del operario", minutos: fases.operario },
        { nombre: "Máquina con operario", minutos: fases.maquina_atendida },
        { nombre: "Máquina autónoma", minutos: fases.maquina },
        { nombre: "Atención sin verificar", minutos: fases.sin_verificar },
      ].filter((f) => f.minutos > 0)
    : [];
  if (!tiempos.length && !atencion.length) return null;
  return (
    <details className={s.desglose}>
      <summary>Detalle del tiempo</summary>
      {[
        { titulo: "Cotización", datos: tiempos },
        { titulo: "Atención prevista", datos: atencion },
      ].map(
        ({ titulo, datos }) =>
          datos.length > 0 && (
            <div key={titulo}>
              <b>{titulo}</b>
              {datos.map((dato, i) => (
                <div key={i}>
                  <span>{dato.nombre}</span>
                  <span>{duracionTaller(dato.minutos)}</span>
                </div>
              ))}
            </div>
          ),
      )}
      {tiempos.length > 0 && atencion.length > 0 && (
        <span>Ambos desgloses describen el mismo tiempo.</span>
      )}
    </details>
  );
}

function Nodo({ paso, fecha, depende }: { paso: PasoPrevisto; fecha: Formato; depende?: string }) {
  const { detalle, horario } = paso;
  const Icono = paso.externo
    ? Truck
    : paso.material
      ? Package
      : detalle.componente
        ? Boxes
        : detalle.internas.length
          ? Layers3
          : Workflow;
  const tipo = paso.externo
    ? "Tercerizado"
    : paso.material
      ? detalle.compartido ? "Trabajo compartido" : "Material"
      : detalle.compartido
        ? "Trabajo compartido"
        : (detalle.componente ?? (detalle.internas.length ? "Nodo compuesto" : "Operación"));
  return (
    <article className={`${ruta.node} ${ruta[paso.tipo.toLowerCase()]} ${s.nodo}`}>
      <div className={ruta.nodeIcon}>
        <Icono aria-hidden />
      </div>
      <div className={ruta.nodeCopy}>
        <span>{tipo}</span>
        <strong>{paso.nombre}</strong>
        <small>
          <Duracion paso={paso} />
        </small>
      </div>
      <div className={s.datosPaso}>
        {detalle.opcional && <span className={s.opcional}>Opcional activado</span>}
        {detalle.nivel && <span>Nivel · {detalle.nivel}</span>}
        {detalle.requeridoPor && <span>Requerido por {detalle.requeridoPor}</span>}
        {detalle.compartido && <span>{detalle.compartido.join(" · ")}</span>}
        {detalle.internas.length > 0 && <span>{detalle.internas.join(" · ")}</span>}
        {depende && <span>Después de {depende}</span>}
        {paso.externo ? (
          <span>{detalle.proveedor ?? "Proveedor externo"}</span>
        ) : (
          !paso.material && (
            <>
              {(paso.estacion || paso.maquina) && (
                <span className={s.recurso}>
                  <Factory />
                  {[paso.estacion, paso.maquina].filter(Boolean).join(" · ")}
                </span>
              )}
              {(paso.personas.length > 0 || paso.manual) && (
                <span className={s.recurso}>
                  <Users />
                  {paso.personas.length
                    ? `${paso.manual ? "Elegido" : "Previsto"} · ${paso.personas.join(", ")}`
                    : "Personal elegido"}
                </span>
              )}
            </>
          )
        )}
        {horario && !paso.material && (
          <div className={s.horario}>
            <span>
              {fecha(horario.inicio)} → {fecha(horario.fin)}
            </span>
            {horario.esperaMin > 0 && <span>Espera previa · {tiempoTranscurrido(horario.esperaMin)}</span>}
            {horario.preparacionMin > 0 && (
              <span>Separación posterior · {duracionTaller(horario.preparacionMin)}</span>
            )}
            {horario.parcial && <span>Horario aproximado</span>}
          </div>
        )}
        <Desglose paso={paso} />
        {paso.problema && <span className={s.alerta}>{paso.problema}</span>}
      </div>
    </article>
  );
}

function Recorrido({ producto, lista, fecha }: { producto: Producto; lista: boolean; fecha: Formato }) {
  const lienzo = useRef<HTMLDivElement>(null);
  const [limites, setLimites] = useState({ principio: true, fin: false });
  const momentos = producto.columnas.length;
  useEffect(() => {
    const el = lienzo.current;
    if (!el || lista || momentos < 2) return;
    const actualizar = () => {
      const principio = el.scrollLeft <= 1;
      const fin = el.scrollWidth - el.scrollLeft <= el.clientWidth + 1;
      setLimites((prev) =>
        prev.principio === principio && prev.fin === fin ? prev : { principio, fin },
      );
    };
    const observer = new ResizeObserver(actualizar);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    el.addEventListener("scroll", actualizar);
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", actualizar);
    };
  }, [lista, momentos]);
  const nombres = new Map(producto.pasos.map((p) => [p.clave, p.nombre]));
  const ramas = producto.columnas.some((c) => c.length > 1);
  if (!producto.pasos.length)
    return producto.motivo ? null : (
      <p className={s.mensaje}>Este producto no tiene operaciones de taller en la cotización.</p>
    );
  return (
    <div className={s.recorrido} data-lista={lista}>
      <div
        className={`${ruta.viewport} ${s.viewport}`}
        ref={lienzo}
        role="region"
        aria-label={`Recorrido de ${producto.nombre}`}
        tabIndex={0}
      >
        <div className={`${ruta.canvas} ${s.canvas}`}>
          <div className={ruta.endpoint} aria-hidden>
            <span />
            <b>INICIO</b>
          </div>
          {producto.columnas.map((columna, i) => (
            <div className={s.tramo} key={columna[0].clave}>
              <ArrowRight aria-hidden />
              <section className={`${ruta.moment} ${s.momento}`}>
                <div className={ruta.momentHead}>
                  <span>MOMENTO {String(i + 1).padStart(2, "0")}</span>
                  {columna.length > 1 && <b>{columna.length} en paralelo</b>}
                </div>
                <div className={ruta.nodes}>
                  {columna.map((paso) => (
                    <Nodo
                      key={paso.clave}
                      paso={paso}
                      fecha={fecha}
                      depende={
                        ramas ? paso.anteriores.map((k) => nombres.get(k)).join(", ") : undefined
                      }
                    />
                  ))}
                </div>
              </section>
            </div>
          ))}
          <div className={`${ruta.endpoint} ${ruta.end}`} aria-hidden>
            <span />
            <b>FIN</b>
          </div>
        </div>
      </div>
      {!lista && producto.columnas.length > 1 && (
        <div className={s.controles}>
          <span>
            {producto.columnas.length} momentos{ramas && " · Hay pasos que pueden hacerse en paralelo"}
          </span>
          {!(limites.principio && limites.fin) && (
            <div>
              {[-1, 1].map((dir) => (
                <ActionButton
                  key={dir}
                  size="sm"
                  variant="outline"
                  isIconOnly
                  isDisabled={dir < 0 ? limites.principio : limites.fin}
                  aria-label={dir < 0 ? "Momento anterior" : "Momento siguiente"}
                  onPress={() => {
                    const el = lienzo.current;
                    const ancho = el?.querySelector<HTMLElement>("section")?.offsetWidth ?? 230;
                    el?.scrollBy({ left: dir * (ancho + 38), behavior: "smooth" });
                  }}
                >
                  <ArrowRight style={{ transform: dir < 0 ? "rotate(180deg)" : undefined }} />
                </ActionButton>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Cargas({ plan, taller, fecha }: Pick<Props, "plan" | "taller"> & { fecha: Formato }) {
  const cola = useMemo(() => contarCola(taller), [taller]);
  const maximo = Math.max(1, ...plan.cargas.map((c) => c.minutos));
  if (!plan.cargas.length) return null;
  return (
    <section className={s.bloque} aria-label="Carga por estación">
      <div className={s.cabecera}>
        <h3>
          <Factory /> Carga por estación
        </h3>
        <span>
          {plan.operativos} {plan.operativos === 1 ? "paso interno" : "pasos internos"}
        </span>
      </div>
      <div className={s.tabla}>
        <table>
          <thead>
            <tr>
              <th>Estación</th>
              <th>Esta orden</th>
              {taller && (
                <>
                  <th>En cola</th>
                  <th>Mayor espera</th>
                  <th>Fin previsto</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {plan.cargas.map((c) => (
              <tr key={c.id}>
                <th scope="row">
                  {c.nombre}
                  <small>
                    {c.pasos} {c.pasos === 1 ? "paso" : "pasos"}
                  </small>
                </th>
                <td data-titulo="Esta orden">
                  {c.sinTiempo === c.pasos ? "Sin duración" : duracionTaller(c.minutos)}
                  {c.sinTiempo > 0 && c.sinTiempo !== c.pasos && <small>Tiempo parcial</small>}
                  {c.historicos > 0 && <small>Incluye mediana histórica</small>}
                  <div className={s.barra} aria-hidden>
                    <span style={{ width: `${(100 * c.minutos) / maximo}%` }} />
                  </div>
                </td>
                {taller && (
                  <>
                    <td data-titulo="En cola">{c.id ? (cola.get(c.id) ?? 0) : "—"}</td>
                    <td data-titulo="Mayor espera">
                      {c.espera == null ? "—" : tiempoTranscurrido(c.espera)}
                    </td>
                    <td data-titulo="Fin previsto">
                      {c.hasta && c.programados === c.pasos
                        ? (c.aproximado ? "≈ " : "") + fecha(c.hasta)
                        : "—"}
                      {c.programados > 0 && c.programados < c.pasos && <small>Horario parcial</small>}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {taller && (
        <p className={s.pie}>
          La cola cuenta pasos abiertos de otras órdenes. La espera incluye horarios no laborables y
          disponibilidad de recursos.
        </p>
      )}
    </section>
  );
}

export function ProduccionPrevistaTab({
  plan,
  taller,
  conEta,
  calculando,
  errorTaller,
  fin,
  entregas,
  listos,
  distribuidos,
  onProducto,
  planificacion,
  children,
}: Props) {
  const [vista, setVista] = useState("ruta");
  const formato = useMemo(
    () =>
      new Intl.DateTimeFormat("es-AR", {
        timeZone: taller?.zona ?? "America/Argentina/Buenos_Aires",
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }),
    [taller?.zona],
  );
  const fecha: Formato = (d) => formato.format(d).replace(",", " ·");
  if (!plan.productos.length)
    return (
      <section className={`${s.panel} ${s.vacio}`}>
        {listos.length ? <CheckCircle2 /> : <Factory />}
        <h3>{listos.length ? "Producción finalizada en mostrador" : "Todavía no hay productos"}</h3>
        <p>
          {listos.length
            ? "Estos productos ya están listos y no generan carga de taller."
            : "Agregá productos para ver su recorrido y la carga de las estaciones."}
        </p>
        <ActionButton size="sm" variant="outline" onPress={() => onProducto()}>
          Ir a Productos
        </ActionButton>
      </section>
    );
  const cargando = conEta && (calculando || (!taller && !errorTaller));
  const incompleta = plan.sinTiempo > 0 || plan.sinReceta > 0;
  const espera = plan.mayorEspera;
  const esperaCompleta =
    plan.operativos > 0 && plan.cargas.every((c) => c.id && c.programados === c.pasos);
  return (
    <section className={s.panel} aria-label="Producción prevista">
      <header className={s.intro}>
        <h2>Producción prevista</h2>
        <p>
          {conEta
            ? "Simulación con la carga actual del taller. No reserva horarios ni personal."
            : "Recorridos y tiempos de la cotización. La previsión de horarios no está habilitada."}
        </p>
      </header>
      <dl className={s.metricas}>
        <div>
          <dt>
            <Clock3 /> {incompleta ? "Carga parcial" : "Trabajo en taller"}
          </dt>
          <dd>{incompleta && !plan.minutos ? "Por estimar" : duracionTaller(plan.minutos)}</dd>
          <small>
            {plan.externos
              ? `${plan.externos} ${plan.externos === 1 ? "paso externo" : "pasos externos"} aparte`
              : "Suma de operaciones internas"}
          </small>
        </div>
        {conEta && (
          <div>
            <dt>
              <Factory /> Fin de producción
            </dt>
            <dd>{cargando ? "Calculando…" : (fin ?? "Por confirmar")}</dd>
            <small>
              {taller
                ? `Taller actualizado a las ${fecha(taller.ahora).slice(-5)}`
                : "Según horarios del taller"}
            </small>
          </div>
        )}
        {conEta && (
          <div>
            <dt>
              <GitBranch /> Mayor espera
            </dt>
            <dd>
              {espera?.espera
                ? tiempoTranscurrido(espera.espera)
                : cargando
                  ? "Calculando…"
                  : !plan.operativos
                    ? "No aplica"
                    : esperaCompleta
                      ? "Sin espera"
                      : "Por confirmar"}
            </dd>
            <small>
              {espera?.nombre ?? "Antes de iniciar un paso interno"}
              {espera && !esperaCompleta && " · Estimación parcial"}
            </small>
          </div>
        )}
      </dl>
      {conEta && errorTaller && (
        <p role="status" className={s.mensaje}>
          No se pudo consultar el taller. Se volverá a intentar en un minuto.
        </p>
      )}
      {plan.avisos.length > 0 && (
        <div className={s.avisos}>
          <CircleAlert />
          <span>{plan.avisos.join(" · ")}</span>
        </div>
      )}
      {listos.length > 0 && (
        <p className={s.pie}>Listos en mostrador, sin carga adicional · {listos.join(", ")}</p>
      )}
      {planificacion}
      <Cargas plan={plan} taller={taller} fecha={fecha} />
      <div className={s.titulo}>
        <h3>Recorridos por producto</h3>
        <SegmentedControl
          aria-label="Vista de producción"
          value={vista}
          onChange={setVista}
          options={[
            { value: "ruta", label: "Ruta", icon: <Workflow aria-hidden /> },
            { value: "lista", label: "Lista", icon: <List aria-hidden /> },
          ]}
        />
      </div>
      {plan.productos.map((p, i) => {
        const entrega = entregas.find((e) => e.id === p.id);
        const lotes = distribuidos.includes(p.id);
        const tieneFin = !p.eta?.sinEstimar && p.eta?.finEstimado;
        return (
          <details key={p.id} className={s.bloque} open={i === 0 || plan.productos.length < 3}>
            <summary className={s.producto}>
              <ChevronDown />
              <span>
                <strong>{p.nombre}</strong>
                <small>
                  {[
                    `${p.cantidad.toLocaleString("es-AR")} ${formatUnidad(p.unidad)}`,
                    p.ruta || (p.medida ? "Trabajo a medida" : "Ruta del producto"),
                    `${p.pasos.length} ${p.pasos.length === 1 ? "paso" : "pasos"}`,
                  ].join(" · ")}
                </small>
              </span>
              <span className={s.fechas}>
                {conEta && (
                  <span>
                    Fin · {tieneFin ? fecha(tieneFin) : cargando ? "Calculando…" : "Por confirmar"}
                  </span>
                )}
                {entrega && (
                  <small>
                    {entrega.sugerida ? "Sugerencia" : "Entrega"} · {entrega.fecha ? formatFechaOrden(entrega.fecha) : "Por confirmar"}
                  </small>
                )}
              </span>
            </summary>
            {p.motivo && <p className={s.mensaje}>{p.motivo}</p>}
            {lotes && (
              <p className={s.mensaje}>
                La ruta corresponde al producto completo. Revisá las fechas de cada lote en Productos.
              </p>
            )}
            {!lotes && entrega?.plazo && entrega.plazo !== "ok" && (
              <p className={s.mensaje}>
                {entrega.sugerida
                  ? "La previsión cambió. Revisá la fecha sugerida antes de confirmar."
                  : entrega.plazo === "tarde"
                  ? "El taller terminaría después de la entrega elegida."
                  : "La entrega deja menos margen que el sugerido."}
              </p>
            )}
            <NotaProduccion texto={p.nota} />
            <Recorrido producto={p} lista={vista === "lista"} fecha={fecha} />
            <div className={s.acciones}>
              <span>{p.adicionales?.length ? `Adicionales · ${p.adicionales.join(" · ")}` : ""}</span>
              <ActionButton size="sm" variant="ghost" onPress={() => onProducto(p.id)}>
                Ver producto <ArrowRight />
              </ActionButton>
            </div>
          </details>
        );
      })}
      {children}
    </section>
  );
}
