"use client";

import { useEffect, useState } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { SelectField } from "@/components/design-system/select-field";
import { ActionButton } from "@/components/design-system/action-button";
import { SelectBuscable } from "@/components/ui/select-buscable";
import { useConfigRegional } from "@/components/navigation/config-regional-provider";
import { formatearMoneda } from "@/lib/moneda";
import {
  getRendimientoProducto,
  type EventoPrecioPanel,
  type GranularidadPanel,
  type OpcionProductoPanel,
  type PuntoRendimientoPanel,
  type MetaPanel,
} from "@/lib/panel-api";
import { fechaDelReporte } from "@/lib/reporte-resumen";
import { TremorSeriesChart, type ChartStyle } from "./charts/tremor-charts";
import { NoData, ReportCard } from "./reportes-ui";
import shared from "./reportes.module.css";
import styles from "./reporte-producto.module.css";

const numero = (n: number) =>
  n.toLocaleString("es-AR", { maximumFractionDigits: 2 });
const labels: Record<string, string> = {
  unidad: "Unidades",
  m2: "m²",
  metro_lineal: "Metros lineales",
};
const agrupaciones = [
  { value: "dia", label: "Día" },
  { value: "semana", label: "Semana" },
  { value: "mes", label: "Mes" },
] as const;

function variacion(actual: number, anterior?: number) {
  if (anterior == null || anterior <= 0) return "";
  const pct = ((actual - anterior) / anterior) * 100;
  return ` (${pct > 0 ? "+" : ""}${numero(pct)}%)`;
}

const preferenciaGrafico = "grafoprint.reportes.producto.grafico";

const tituloEvento: Record<EventoPrecioPanel["tipo"], string> = {
  aumento: "Aumento de precio",
  baja: "Baja de precio",
  regla: "Cambio de regla de precio",
};

function describirEvento(evento: EventoPrecioPanel) {
  return `${tituloEvento[evento.tipo]} · ${fechaDelReporte(evento.fecha, "dia", true)}`;
}

function graficoPreferido(): ChartStyle {
  try {
    return typeof window !== "undefined" &&
      window.localStorage.getItem(preferenciaGrafico) === "bar"
      ? "bar"
      : "line";
  } catch {
    return "line";
  }
}

function Evolucion({
  producto,
  desde,
  hasta,
  agrupacion,
  grafico,
  cambiarGrafico,
}: {
  producto: string;
  desde: string;
  hasta: string;
  agrupacion: GranularidadPanel;
  grafico: ChartStyle;
  cambiarGrafico: (tipo: ChartStyle) => void;
}) {
  const { moneda } = useConfigRegional();
  const [puntos, setPuntos] = useState<PuntoRendimientoPanel[]>();
  const [error, setError] = useState("");
  const [intento, setIntento] = useState(0);
  const [medida, setMedida] = useState("");
  useEffect(() => {
    let activo = true;
    getRendimientoProducto(producto, agrupacion, { desde, hasta })
      .then((res) => {
        if (activo) setPuntos(res);
      })
      .catch((err: unknown) => {
        if (activo)
          setError(err instanceof Error ? err.message : "Volvé a intentar.");
      });
    return () => {
      activo = false;
    };
  }, [producto, agrupacion, desde, hasta, intento]);

  if (error)
    return (
      <div className={styles.loadState} role="alert">
        <strong>No se pudo cargar el rendimiento</strong>
        <p>{error}</p>
        <ActionButton
          variant="outline"
          onPress={() => {
            setError("");
            setIntento((i) => i + 1);
          }}
        >
          Reintentar
        </ActionButton>
      </div>
    );
  if (!puntos)
    return (
      <div className={styles.loadState} role="status">
        Cargando rendimiento…
      </div>
    );
  const eventos = puntos.flatMap((p) => p.eventosPrecio ?? []);
  const hayVentas = puntos.some((p) => p.ordenes > 0);
  if (!hayVentas && !eventos.length)
    return (
      <NoData
        title="Sin ventas del producto en el período"
        description="Podés ampliar el rango de fechas o elegir otro producto."
      />
    );
  const unidades = [
    ...new Set(puntos.flatMap((p) => Object.keys(p.cantidades))),
  ].sort();
  const etiqueta = (u: string) => labels[u] ?? u;
  const titulo = medida ? etiqueta(medida) : "Ventas netas";
  const formato = medida ? numero : (n: number) => formatearMoneda(n, moneda);
  const fecha = (s: string) => fechaDelReporte(s, agrupacion, true);
  const filas = puntos.map((p) => ({
    fecha: p.fecha,
    valor: medida ? (p.cantidades[medida] ?? 0) : p.ventas,
  }));
  const marcas = new Map<string, string>();
  for (const { fecha, eventosPrecio } of puntos) {
    if (eventosPrecio?.length) {
      marcas.set(
        fecha,
        eventosPrecio.length === 1
          ? describirEvento(eventosPrecio[0])
          : `${eventosPrecio.length} cambios de precio`,
      );
    }
  }

  // El eje usa la fuente monoespaciada de 11 px. Reservar también el margen
  // del tick y espacio para el redondeo del extremo que hace Recharts.
  const magnitud = filas.reduce(
    (max, p) => Math.max(max, Math.abs(p.valor)),
    0,
  );
  const anchoEje = Math.max(64, formato(-magnitud).length * 7 + 24);

  return (
    <>
      <div className={styles.mixToolbar}>
        <div className={styles.categorySelect}>
          <span>Mostrar en el gráfico</span>
          <SelectField
            aria-label="Mostrar en el gráfico"
            value={medida}
            onChange={setMedida}
            options={[
              { value: "", label: "Ventas netas" },
              ...unidades.map((u) => ({ value: u, label: etiqueta(u) })),
            ]}
          />
        </div>
        <ToggleGroup
          aria-label="Tipo de gráfico"
          variant="outline"
          value={[grafico]}
          onValueChange={([tipo]) => {
            if (tipo === "line" || tipo === "bar") cambiarGrafico(tipo);
          }}
        >
          <ToggleGroupItem value="line">Líneas</ToggleGroupItem>
          <ToggleGroupItem value="bar">Barras</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className={shared.chartWrap}>
        {!hayVentas && (
          <p className={styles.toolbarHint}>
            Sin ventas del producto en el período.
          </p>
        )}
        <TremorSeriesChart
          variant={grafico}
          annotations={
            marcas.size
              ? { legend: "Cambio de precio de catálogo", periods: marcas }
              : undefined
          }
          yAxisWidth={anchoEje}
          data={filas}
          index="fecha"
          categories={[{ key: "valor", label: titulo, color: "var(--accent)" }]}
          label={titulo + " por período"}
          valueFormatter={formato}
          tickFormatter={(s) => fechaDelReporte(s, agrupacion)}
          labelFormatter={fecha}
        />
      </div>
      {eventos.length > 0 && (
        <details className={shared.dataDetails}>
          <summary>
            Ver{" "}
            {eventos.length === 1
              ? "1 cambio de precio"
              : `${eventos.length} cambios de precio`}
          </summary>
          <ol className={styles.eventosPrecio}>
            {eventos.map((evento, i) => (
              <li key={i}>
                <time dateTime={evento.fecha}>
                  {fechaDelReporte(evento.fecha, "dia", true)}
                </time>
                {tituloEvento[evento.tipo]}
              </li>
            ))}
          </ol>
        </details>
      )}
      <details className={shared.dataDetails}>
        <summary>Comparar ventas, cantidades y órdenes</summary>
        <p>
          La variación compara con la fila anterior cuando su valor supera cero.
          Los períodos de los extremos incluyen sólo los días consultados hasta
          hoy.
        </p>
        <div className={shared.tableScroll}>
          <table className={shared.table} aria-label="Evolución del producto">
            <thead>
              <tr>
                <th>Período</th>
                <th>Ventas sin IVA</th>
                {unidades.map((u) => (
                  <th key={u}>{etiqueta(u)}</th>
                ))}
                <th>OT</th>
              </tr>
            </thead>
            <tbody>
              {puntos.map((p, i) => {
                const anterior = puntos[i - 1];
                return (
                  <tr key={p.fecha}>
                    <th scope="row">
                      {agrupacion === "semana" ? "Semana del " : ""}
                      {fecha(p.fecha)}
                    </th>
                    <td>
                      {formatearMoneda(p.ventas, moneda)}
                      {variacion(p.ventas, anterior?.ventas)}
                    </td>
                    {unidades.map((u) => (
                      <td key={u}>
                        {numero(p.cantidades[u] ?? 0)}
                        {variacion(
                          p.cantidades[u] ?? 0,
                          anterior ? (anterior.cantidades[u] ?? 0) : undefined,
                        )}
                      </td>
                    ))}
                    <td>{numero(p.ordenes)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </details>
    </>
  );
}

export function RendimientoProducto({
  productos,
  meta,
}: {
  productos: OpcionProductoPanel[];
  meta: MetaPanel;
}) {
  const [grafico, setGrafico] = useState<ChartStyle>(graficoPreferido);
  function cambiarGrafico(tipo: ChartStyle) {
    setGrafico(tipo);
    try {
      window.localStorage.setItem(preferenciaGrafico, tipo);
    } catch {
      // Con el almacenamiento deshabilitado, la elección dura toda la vista.
    }
  }
  const [seleccion, setSeleccion] = useState("");
  const [agrupacion, setAgrupacion] = useState<GranularidadPanel>(
    meta.granularidad,
  );
  const producto = productos.some((p) => p.clave === seleccion)
    ? seleccion
    : productos[0]?.clave;
  return (
    <ReportCard
      title="Rendimiento de productos"
      description="Evolución de las cantidades vendidas y las ventas netas de un producto en el período elegido."
    >
      {!producto ? (
        <NoData
          title="Sin productos para consultar"
          description="Los productos del catálogo y los trabajos emitidos aparecen acá."
        />
      ) : (
        <>
          <div className={styles.mixToolbar}>
            <div className={styles.categorySelect}>
              <span>Producto</span>
              <SelectBuscable
                ariaLabel="Buscar producto"
                placeholderBusqueda="Buscar por nombre o código"
                minimoParaBuscar={0}
                value={producto}
                onChange={setSeleccion}
                opciones={productos.map((p) => ({
                  value: p.clave,
                  label: p.nombre,
                  detalle: p.codigo,
                }))}
              />
            </div>
            <div className={styles.categorySelect}>
              <span>Agrupar por</span>
              <SelectField
                aria-label="Agrupar rendimiento por"
                value={agrupacion}
                onChange={(v) => {
                  const elegida = agrupaciones.find((a) => a.value === v);
                  if (elegida) setAgrupacion(elegida.value);
                }}
                options={agrupaciones}
              />
            </div>
          </div>
          <Evolucion
            key={[
              producto,
              agrupacion,
              meta.rango.desde,
              meta.rango.hasta,
            ].join("/")}
            grafico={grafico}
            cambiarGrafico={cambiarGrafico}
            producto={producto}
            agrupacion={agrupacion}
            desde={meta.rango.desde}
            hasta={meta.rango.hasta}
          />
        </>
      )}
    </ReportCard>
  );
}
