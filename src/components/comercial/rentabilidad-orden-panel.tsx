"use client";
import { useState } from "react";
import { ArrowRight, BadgePercent, ChevronRight, Target } from "lucide-react";
import { ActionButton } from "@/components/design-system/action-button";
import { recorrerPasosCotizados, type CostoItemDesglose } from "@/lib/costos-orden";
import type { PropuestaItem } from "@/lib/propuestas";
import type { RentabilidadOrden } from "@/lib/rentabilidad-orden";
import type { RevisionRentabilidad } from "./use-rentabilidad-orden";
import s from "./rentabilidad-orden.module.css";

const etiquetas = {
  objetivo: "En objetivo",
  perdida: "Pérdida",
  bajo: "Margen bajo",
  incompleto: "Incompleto",
  sinVenta: "Sin venta",
};
type Formato = (numero: number) => string;
const pct = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: 2 }) + "%";
type Acciones = {
  onProducto?: (id: string) => void;
  onMateriales?: () => void;
  onSimular?: () => void;
};

function Objetivo({ revision }: { revision: RevisionRentabilidad }) {
  const { objetivo, guardar, referencia } = revision;
  const [valor, cambiar] = useState<string | null>(null);
  const [pendiente, esperar] = useState(false);
  const [error, avisar] = useState("");
  async function actualizar() {
    if (!guardar || pendiente || valor == null) return;
    if (!valor.trim() || !Number.isInteger(+valor) || +valor < 0 || +valor > 100) {
      avisar("Ingresá un porcentaje entero entre 0 y 100.");
      return;
    }
    esperar(true);
    try {
      await guardar(+valor);
      cambiar(null);
    } catch {
      avisar("No se pudo guardar el objetivo. Se conserva el anterior.");
    } finally {
      esperar(false);
    }
  }
  if (guardar && valor !== null)
    return (
      <div className={s.editor}>
        <div className={s.linea}>
          <label>
            Margen objetivo{" "}
            <input
              aria-label="Margen objetivo"
              min="0"
              max="100"
              type="number"
              value={valor}
              disabled={pendiente}
              onChange={(e) => {
                cambiar(e.target.value);
                avisar("");
              }}
            />{" "}
            %
          </label>
          <ActionButton type="button" onPress={() => void actualizar()} isDisabled={pendiente}>
            Guardar objetivo
          </ActionButton>
          <ActionButton
            type="button"
            variant="ghost"
            onPress={() => cambiar(null)}
            isDisabled={pendiente}
          >
            Cancelar
          </ActionButton>
        </div>
        <p>
          Al guardar, actualizás el umbral de margen del Panel para toda la empresa. Las reglas de
          aprobación se mantienen.
        </p>
        {error && <p role="alert">{error}</p>}
      </div>
    );
  return (
    <div className={s.linea}>
      <span>
        Objetivo <strong>{objetivo}%</strong>
      </span>
      {guardar && (
        <ActionButton
          type="button"
          variant="ghost"
          onPress={() => {
            cambiar(String(objetivo));
            avisar("");
          }}
        >
          Editar objetivo
        </ActionButton>
      )}
      {referencia !== "empresa" && (
        <small>
          {referencia === "local"
            ? "Referencia provisoria. No se pudo leer el objetivo de la empresa."
            : "Consultando objetivo…"}
        </small>
      )}
    </div>
  );
}

const importes: Record<string, (d: CostoItemDesglose) => number> = {
  materiales: (d) => d.materialesTotal,
  "centro-costo": (d) => d.tiempoTotal + d.tiempoExtraTotal,
  proveedor: (d) => d.tercerizadoTotal,
  cargos: (d) => d.cargosTotal,
  "sin-desglosar": (d) =>
    Math.max(
      0,
      d.costo -
        d.materialesTotal -
        d.tiempoTotal -
        d.tiempoExtraTotal -
        d.tercerizadoTotal -
        d.cargosTotal,
    ),
};
function Resultado({ datos, fmt }: { datos: RentabilidadOrden; fmt: Formato }) {
  const t = datos.totales;
  const redondeo =
    t.margenMonto -
    (datos.brutoProductos - t.cargosOrdenTotal - t.comisionesTotal - t.costosInternosTotal);
  const filas = [
    ["Venta neta", t.precioNeto],
    ["Costo de productos", -t.costoItems],
    ["Margen bruto de productos", datos.brutoProductos],
    ["Cargos de la orden", -t.cargosOrdenTotal],
    ["Impuestos internos", -t.costosInternosTotal],
    ["Comisiones", -t.comisionesTotal],
  ] as [string, number][];
  if (Math.abs(redondeo) > 1e-7) filas.push(["Ajuste de redondeo", redondeo]);
  return (
    <div className={s.columnas}>
      <section className={s.tarjeta}>
        <h3>De la venta al margen</h3>
        {filas.map(([titulo, monto]) => (
          <div className={s.linea} key={titulo}>
            <span>{titulo}</span>
            <strong>{fmt(monto)}</strong>
          </div>
        ))}
        <div className={s.resultado}>
          <strong>{datos.parcial ? "Margen parcial" : "Margen de la orden"}</strong>
          <strong>{fmt(t.margenMonto)}</strong>
        </div>
        {datos.equilibrio !== null && (
          <p>
            Venta neta de equilibrio <b>{fmt(datos.equilibrio)}</b>
            {datos.ventaObjetivo !== null && datos.objetivo > 0 && (
              <>
                {" "}
                · Para alcanzar el {datos.objetivo}% <b>{fmt(datos.ventaObjetivo)}</b>
              </>
            )}
            . Estimación con la misma proporción de productos y tasas.
          </p>
        )}
      </section>
      <section className={s.tarjeta}>
        <h3>Distribución del costo</h3>
        {t.composicion.map((c) => (
          <details key={c.key} className={`${s.rubro} ${s.categoria}`}>
            <summary>
              <span>
                <ChevronRight />
                {c.key === "centro-costo"
                  ? "Producción"
                  : c.key === "proveedor"
                    ? "Tercerización"
                    : c.label}
              </span>
              <small>{pct(c.pct)}</small>
              <strong>{fmt(c.monto)}</strong>
            </summary>
            <div className={s.detalle}>
              {datos.lineas.map((l) => {
                const monto = importes[c.key]?.(l.desglose);
                return (
                  !l.sinCostear &&
                  monto > 0 && (
                    <div key={l.itemId} className={s.linea}>
                      <span>{l.nombre}</span>
                      <b>{fmt(monto)}</b>
                    </div>
                  )
                );
              })}
              {c.key === "cargos" && t.cargosOrdenTotal > 0 && (
                <div className={s.linea}>
                  <span>Toda la orden</span>
                  <b>{fmt(t.cargosOrdenTotal)}</b>
                </div>
              )}
            </div>
          </details>
        ))}
        <div className={s.barra} aria-hidden="true">
          {t.composicion.map((c) => (
            <i key={c.key} style={{ width: c.pct + "%" }} />
          ))}
        </div>
        <p>
          {t.composicion.length
            ? "Abrí un rubro para ver cuánto aporta cada producto."
            : "Todavía no hay costos para distribuir."}
        </p>
      </section>
    </div>
  );
}

function Pasos({ item, fmt }: { item: PropuestaItem; fmt: Formato }) {
  const pasos: Array<{ nombre: string; costo: number; interno?: boolean }> = [];
  recorrerPasosCotizados(item.cotizacion, (p, ctx) => {
    if (p.activado === false || !(p.costoTotal > 0)) return;
    pasos.push({
      nombre: (ctx.componente ? "Componente · " : "") + (p.nombreVisible || p.familiaCodigo),
      costo: p.costoTotal,
    });
    for (const op of p.operacionesInternas ?? [])
      if (op.activada !== false && op.costoTotal > 0)
        pasos.push({ nombre: op.nombre, costo: op.costoTotal, interno: true });
  });
  return (
    pasos.length > 0 && (
      <div className={s.pasos}>
        <b>Pasos incluidos en el costo</b>
        {pasos.map((p, i) => (
          <div key={i} className={s.linea}>
            <span>{p.interno ? "↳ " + p.nombre : p.nombre}</span>
            <span>{fmt(p.costo)}</span>
          </div>
        ))}
      </div>
    )
  );
}

const orden = { perdida: 0, incompleto: 1, bajo: 2, sinVenta: 3, objetivo: 4 };
function Productos({
  datos,
  items,
  fmt,
  onProducto,
}: { datos: RentabilidadOrden; items: PropuestaItem[]; fmt: Formato } & Acciones) {
  const lineas = datos.lineas
    .map((linea, i) => ({ linea, item: items[i] }))
    .sort((a, b) => orden[a.linea.estado] - orden[b.linea.estado]);
  return (
    <section className={s.tarjeta}>
      <h3>Margen por producto</h3>
      <p>
        Antes de cargos generales{datos.canje ? " y del canje" : ""}. Abrí cada producto para revisar su
        costo.
      </p>
      {lineas.map(({ linea: l, item }) => {
        const d = l.desglose;
        return (
          <details key={l.itemId} className={s.producto}>
            <summary>
              <span>
                <ChevronRight />
                {l.nombre}
                {l.estimado ? " · estimado" : ""}
              </span>
              <span data-estado={l.estado}>{etiquetas[l.estado]}</span>
              <strong>{l.motivo ? "—" : fmt(d.margenMonto)}</strong>
              <b>{l.motivo || d.precioNeto <= 0 ? "—" : pct(d.margenPct)}</b>
            </summary>
            <div className={s.detalle}>
              {l.motivo && (
                <strong>
                  {l.motivo}
                  {l.sinPrecio.length > 0 ? " · " + l.sinPrecio.join(", ") : ""}
                </strong>
              )}
              {!l.sinCostear && (
                <>
                  <div className={s.linea}>
                    <span>Venta neta</span>
                    <b>{fmt(d.precioNeto)}</b>
                  </div>
                  <div className={s.linea}>
                    <span>Costo de producto</span>
                    <b>{fmt(d.costo)}</b>
                  </div>
                  <div className={s.linea}>
                    <span>Impuestos internos y comisiones</span>
                    <b>{fmt(d.costosInternosTotal + d.comisionesTotal)}</b>
                  </div>
                  <Pasos item={item} fmt={fmt} />
                </>
              )}
              {onProducto && (
                <ActionButton type="button" variant="outline" onPress={() => onProducto(l.itemId)}>
                  Ir al producto <ArrowRight />
                </ActionButton>
              )}
            </div>
          </details>
        );
      })}
    </section>
  );
}

function Aprovechamiento({
  revision,
  fmt,
  onMateriales,
}: { revision: RevisionRentabilidad; fmt: Formato } & Acciones) {
  const { economia, datos } = revision;
  if (!economia?.soportes.length || !datos) return null;
  const t = datos.totales;
  const potencial = t.margenMonto + economia.ahorro;
  return (
    <section className={s.tarjeta}>
      <div className={s.linea}>
        <h3>Costo del aprovechamiento</h3>
        {onMateriales && (
          <ActionButton variant="ghost" type="button" onPress={onMateriales}>
            Ver materiales <ArrowRight />
          </ActionButton>
        )}
      </div>
      <p>
        Solo se muestran soportes con costo identificable. La distribución por superficie es estimada y
        ya está incluida en Materiales.
      </p>
      {economia.soportes.map((m) => (
        <details key={m.vista.id} className={s.rubro}>
          <summary>
            <span>
              <ChevronRight />
              {m.vista.nombre} · {m.vista.item.productoNombre}
            </span>
            <strong>{fmt(m.total)}</strong>
          </summary>
          <div className={s.detalle}>
            <div className={s.linea}>
              <span>Superficie de las piezas</span>
              <b>{fmt(m.util)}</b>
            </div>
            <div className={s.linea}>
              <span>Superficie cobrada sin ocupar</span>
              <b>{fmt(m.sinOcupar)}</b>
            </div>
            <div className={s.linea}>
              <span>Merma adicional</span>
              <b>{fmt(m.merma)}</b>
            </div>
          </div>
        </details>
      ))}
      {economia.ahorro > 0 && (
        <div className={s.ahorro}>
          <div className={s.linea}>
            <strong>Ahorro potencial de material</strong>
            <strong>{fmt(economia.ahorro)}</strong>
          </div>
          {economia.oportunidades.map((o) => (
            <p key={o.id}>
              {o.nombre} · {o.productos.join(" + ")} · Por separado {fmt(o.separado)} · Juntos{" "}
              {fmt(o.combinado)}
            </p>
          ))}
          {!datos.parcial && !datos.canje && (
            <div className={s.linea}>
              <b>Margen potencial</b>
              <b>
                {fmt(potencial)}
                {t.precioNeto > 0 ? " · " + pct((100 * potencial) / t.precioNeto) : ""}
              </b>
            </div>
          )}
          <p>
            Simulación con la misma venta y tiempos. Los costos, el stock y la orden siguen iguales.
          </p>
        </div>
      )}
    </section>
  );
}

export function RentabilidadOrdenPanel({
  revision,
  items,
  fmt,
  onProducto,
  onSimular,
  onMateriales,
}: {
  revision: RevisionRentabilidad;
  items: PropuestaItem[];
  fmt: Formato;
} & Acciones) {
  const { datos } = revision;
  if (!datos) return null;
  return (
    <section className={s.panel} aria-label="Rentabilidad de la orden">
      <div className={s.cabecera}>
        <div>
          <h2>
            <Target />
            Rentabilidad{" "}
            <span data-estado={datos.estado}>
              {datos.canje ? "Antes del canje" : etiquetas[datos.estado]}
            </span>
          </h2>
          <Objetivo revision={revision} />
        </div>
        {onSimular && (
          <ActionButton type="button" variant="outline" onPress={onSimular}>
            <BadgePercent />
            Simular descuento
          </ActionButton>
        )}
      </div>
      {datos.canje && (
        <p role="status">
          Estos importes son anteriores al canje. Revisá el resultado final en Fidelización.
        </p>
      )}
      {datos.faltantes.length > 0 && (
        <p role="status">
          Revisá los materiales sin precio antes de evaluar el margen · {datos.faltantes.join(", ")}
        </p>
      )}
      <Resultado datos={datos} fmt={fmt} />
      <Productos datos={datos} items={items} fmt={fmt} onProducto={onProducto} />
      <Aprovechamiento revision={revision} fmt={fmt} onMateriales={onMateriales} />
    </section>
  );
}
