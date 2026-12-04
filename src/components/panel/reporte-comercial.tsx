"use client";

import { type ReactNode } from "react";
import {
  ChartNoAxesCombinedIcon,
  ChevronDownIcon,
  LayersIcon,
  ReceiptTextIcon,
  UserPlusIcon,
  HistoryIcon,
} from "lucide-react";
import { useConfigRegional } from "@/components/navigation/config-regional-provider";
import { abreviarMoneda, formatearMoneda } from "@/lib/moneda";
import { technologyCodeLabel } from "@/lib/maquinaria-tecnologias";
import { fechaDelReporte } from "@/lib/reporte-resumen";
import type {
  ComercialPanel,
  MetaPanel,
  RankingPanel,
} from "@/lib/panel-api";
import { cn } from "@/lib/utils";
import { nombreCanalVenta } from '@/lib/canales-venta';
import { TablaParticipacion, VentasPorProducto } from "./participacion-ventas";
import { Metric, NoData, ReportCard, ReportSource, IvaReference, SalesScopeNote } from "./reportes-ui";
import { TremorAreaChart, TremorSparkAreaChart } from "./charts/tremor-charts";
import shared from "./reportes.module.css";
import styles from "./reporte-comercial.module.css";

const numero = (n: number) =>
  n.toLocaleString("es-AR", { maximumFractionDigits: 2 });
const porcentaje = (n: number) =>
  `${n.toLocaleString("es-AR", { maximumFractionDigits: 1 })}%`;
const agrupacion = { dia: "día", semana: "semana", mes: "mes" };

function DataDetails({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <details className={shared.dataDetails}>
      <summary>
        {title}
        <ChevronDownIcon aria-hidden="true" />
      </summary>
      <div className={shared.tableScroll}>{children}</div>
    </details>
  );
}

function Ranking({ rows, label }: { rows: RankingPanel[]; label: string }) {
  const { moneda } = useConfigRegional();
  const max = Math.max(...rows.map((r) => r.facturado), 1);
  if (!rows.length)
    return (
      <NoData
        title="Sin ventas en este período"
        description="El ranking se completa con las órdenes emitidas del rango seleccionado."
      />
    );
  return (
    <div className={shared.tableScroll}>
      <table className={shared.table} aria-label={label}>
        <thead>
          <tr>
            <th scope="col">
              {label === "Clientes principales" ? "Cliente" : "Vendedor"}
            </th>
            <th scope="col">Órdenes</th>
            <th scope="col">Ticket promedio</th>
            <th scope="col">Ventas</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id ?? r.nombre}>
              <th scope="row" data-reporte-exportar={r.nombre}>
                <div className={shared.rankName}>
                  <span aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div>
                    <strong>{r.nombre}</strong>
                    <div
                      className={cn(shared.rankTrack, styles.rankingTrack)}
                      aria-hidden="true"
                    >
                      <span
                        style={{
                          width: `${Math.max(0, (r.facturado / max) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </th>
              <td>{numero(r.ordenes)}</td>
              <td>
                {formatearMoneda(
                  r.ordenes > 0 ? r.facturado / r.ordenes : 0,
                  moneda,
                )}<IvaReference value={r.facturadoConIva == null ? undefined : r.ordenes > 0 ? r.facturadoConIva / r.ordenes : 0} />
              </td>
              <td>{formatearMoneda(r.facturado, moneda)}<IvaReference value={r.facturadoConIva} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Seasonality({ cells }: { cells: ComercialPanel["estacionalidad"] }) {
  const { moneda } = useConfigRegional();
  const months = [...new Set(cells.map((c) => c.mes))].sort();
  const totals = new Map<string, number>();
  const values = new Map<string, Map<string, number>>();
  const references = new Map<string, number | undefined>();
  for (const c of cells) {
    references.set(JSON.stringify([c.categoria, c.mes]), c.montoConIva);
    totals.set(c.categoria, (totals.get(c.categoria) ?? 0) + c.monto);
    if (!values.has(c.categoria)) values.set(c.categoria, new Map());
    const row = values.get(c.categoria)!;
    row.set(c.mes, (row.get(c.mes) ?? 0) + c.monto);
  }
  const categories = [...totals]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name]) => name);
  const max = Math.max(...cells.map((c) => c.monto), 1);
  if (!months.length)
    return (
      <NoData
        title="Todavía no hay historia de ventas"
        description="Este mapa reúne las ventas por categoría de los últimos 12 meses hasta el cierre del rango."
      />
    );
  return (
    <>
      <div className={cn(shared.tableScroll, styles.heatmapScroll)}>
        <table
          className={cn(shared.table, styles.heatmap)}
          aria-label="Estacionalidad por categoría"
        >
          <thead>
            <tr>
              <th scope="col">Categoría</th>
              {months.map((month) => (
                <th key={month} scope="col">
                  {fechaDelReporte(`${month}-01`, "mes")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <tr key={category}>
                <th scope="row">{category}</th>
                {months.map((month) => {
                  const value = values.get(category)?.get(month) ?? 0;
                  const intensity =
                    value > 0 ? 8 + 22 * Math.min(1, value / max) : 0;
                  const exact = formatearMoneda(value, moneda);
                  const reference = references.get(JSON.stringify([category, month]));
                  const conIva = reference == null ? "" : ` · ${formatearMoneda(reference, moneda)} con IVA`;
                  return (
                    <td
                      key={month}
                      data-reporte-exportar={`${exact} sin IVA${conIva}`}
                      title={`${category} · ${fechaDelReporte(`${month}-01`, "mes")}: ${exact} sin IVA${conIva}`}
                    >
                      <span
                        className={styles.heatCell}
                        data-negative={value < 0}
                        style={{
                          background: `color-mix(in srgb, var(--accent) ${intensity}%, var(--canvas-background))`,
                        }}
                      >
                        <span aria-hidden="true">
                          {value === 0 ? "—" : abreviarMoneda(value, moneda)}
                        </span>
                        <span className="sr-only">{exact}</span>
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={styles.heatmapFoot}>
        <p>
          Hasta 8 categorías con más ventas. Se muestran los meses con actividad
          dentro de los últimos 12 meses; un guion indica cero ventas.
        </p>
        <span className={styles.heatLegend}>
          <span>Menor venta</span>
          <i aria-hidden="true" />
          <span>Mayor venta</span>
        </span>
      </div>
      <p className={styles.cardNote}>
        Esta vista muestra la historia disponible. Un índice estacional requiere
        al menos dos años de datos.
      </p>
    </>
  );
}

export function ReporteComercial({
  d,
  verProductos = false,
}: {
  d: ComercialPanel & { meta: MetaPanel };
  verProductos?: boolean;
}) {
  const { moneda } = useConfigRegional();
  const k = d.kpis;
  const money = (n: number) => formatearMoneda(n, moneda);
  const short = (n: number) => abreviarMoneda(n, moneda);
  const date = (f: string) => fechaDelReporte(f, d.granularidad, true);
  const axisDate = (f: string) => fechaDelReporte(f, d.granularidad);
  const range = `${fechaDelReporte(d.meta.rango.desde, "dia", true)} — ${fechaDelReporte(d.meta.rango.hasta, "dia", true)}`;
  return (
    <div className={shared.report}>
      <div className={shared.periodNote}>
        <nav aria-label="Ir a la distribución de ventas" className={styles.accesosVentas}>
          <span>Ventas por</span>
          <a href="#ventas-por-canal">Canal</a>
          <a href="#ventas-por-categoria">Categoría</a>
          {verProductos && <a href="#ventas-por-producto">Producto</a>}
        </nav>
        <span data-reporte-periodo>{range}</span>
      </div>
      <SalesScopeNote />
      <div className={shared.metrics}>
        <Metric
          label="Ventas"
          value={short(k.ventas)}
          detail={`${k.ventasDeltaPct != null ? "vs. período anterior" : "Ventas del período"} · sin IVA${k.ventasDeltaAnualPct != null ? ` · ${k.ventasDeltaAnualPct > 0 ? "+" : ""}${porcentaje(k.ventasDeltaAnualPct)} vs. año anterior` : ""}`}
          delta={k.ventasDeltaPct}
          icon={<ChartNoAxesCombinedIcon />}
          featured
        >
          <IvaReference value={k.ventasConIva} />
          <div className={shared.metricSpark}>
            <TremorSparkAreaChart
              data={d.serie}
              index="fecha"
              category="monto"
            />
          </div>
        </Metric>
        <Metric
          label="Órdenes"
          value={numero(k.ordenes)}
          detail={
            k.ordenesDeltaPct != null
              ? "vs. período anterior"
              : "Emitidas en el período"
          }
          delta={k.ordenesDeltaPct}
          icon={<ReceiptTextIcon />}
        />
        <Metric
          label="Ticket promedio"
          value={short(k.ticketPromedio)}
          detail={`${numero(k.itemsPorOrden)} ítems por orden · sin IVA`}
          icon={<LayersIcon />}
          hint="Ventas netas divididas por la cantidad de órdenes del período."
        >
          <IvaReference value={k.ticketPromedioConIva} />
        </Metric>
        <Metric
          label="Clientes nuevos"
          value={numero(k.nuevosClientes)}
          detail="Primera compra en el período"
          icon={<UserPlusIcon />}
          hint="Se consulta todo el historial para identificar clientes cuya primera orden emitida está dentro del rango."
        />
        <Metric
          label="Clientes dormidos"
          value={numero(k.clientesDormidos)}
          detail="Recurrentes sin actividad reciente"
          icon={<HistoryIcon />}
          hint="Situación actual de clientes recurrentes según su historial de compras. Este indicador no depende del período seleccionado."
        />
      </div>
      <div className={styles.distribuciones}>
        <div id="ventas-por-canal">
          <ReportCard title="Ventas por canal" description="Participación en las ventas sin IVA y en las OT emitidas del período.">
            {d.canales ? (
              <TablaParticipacion
                dimension="Canal"
                label="Participación por canal"
                filas={d.canales.map(c => ({
                  clave: c.canal ?? "",
                  nombre: nombreCanalVenta(c.canal),
                  monto: c.ventas,
                  montoConIva: c.ventasConIva,
                  pct: c.ventasPct,
                  ordenes: { cantidad: c.ordenes, pct: c.ordenesPct },
                }))}
              />
            ) : (
              <p className={styles.cardNote}>El detalle por canal todavía no está disponible.</p>
            )}
          </ReportCard>
        </div>
        <div id="ventas-por-categoria">
          <ReportCard title="Ventas por categoría" description="Categorías ordenadas por su importe de venta sin IVA en el período.">
            <TablaParticipacion dimension="Categoría" label="Ventas por categoría" filas={d.mixCategoria} />
          </ReportCard>
        </div>
      </div>
      {verProductos && <div id="ventas-por-producto" className={styles.detalleProductos}>
        <ReportCard title="Ventas por producto" description="Productos de mayor a menor venta sin IVA. El porcentaje se calcula sobre el total del período.">
          <VentasPorProducto key={d.meta.rango.desde + "/" + d.meta.rango.hasta} rango={d.meta.rango} />
        </ReportCard>
      </div>}
      <div className={styles.chartGrid}>
        <ReportCard
          title="Ventas del período"
          description={`Evolución por ${agrupacion[d.granularidad]} · importes sin IVA`}
          action={
            <ChartNoAxesCombinedIcon
              className={shared.headerIcon}
              aria-hidden="true"
            />
          }
        >
          <div className={shared.chartSummary}>
            <div>
              <span>Total de ventas</span>
              <strong>{money(k.ventas)}</strong><IvaReference value={k.ventasConIva} />
            </div>
            <div>
              <span>Órdenes emitidas</span>
              <strong>{numero(k.ordenes)}</strong>
            </div>
          </div>
          {d.serie.length ? (
            <>
              <div className={shared.chartWrap}>
                <TremorAreaChart
                  data={d.serie}
                  index="fecha"
                  categories={[
                    { key: "monto", label: "Ventas", color: "var(--accent)" },
                  ]}
                  valueFormatter={money}
                  axisFormatter={short}
                  labelFormatter={date}
                  tickFormatter={axisDate}
                  label="Ventas por período"
                />
              </div>
              <DataDetails title="Ver datos de ventas">
                <table className={shared.table} aria-label="Datos de ventas">
                  <thead>
                    <tr>
                      <th scope="col">Período</th>
                      <th scope="col">Ventas sin IVA</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.serie.map((p) => (
                      <tr key={p.fecha}>
                        <th scope="row">{date(p.fecha)}</th>
                        <td>{money(p.monto)}<IvaReference value={p.montoConIva} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </DataDetails>
            </>
          ) : (
            <NoData
              title="Sin ventas en este período"
              description="Probá otro rango para consultar la evolución de las órdenes emitidas."
            />
          )}
        </ReportCard>
        <ReportCard
          title="Mix por tecnología"
          description="Participación sobre las ventas · sin IVA"
        >
          <TablaParticipacion dimension="Tecnología" label="Ventas por tecnología" filas={d.mixTecnologia.map(m => ({ ...m, clave: m.nombre, nombre: technologyCodeLabel(m.nombre) || m.nombre }))} />
        </ReportCard>
        <ReportCard
          title="Evolución del ticket"
          description={`Promedio y mediana por orden · agrupados por ${agrupacion[d.granularidad]}`}
        >
          {d.serieTicket.length ? (
            <>
              <div className={shared.chartWrap}>
                <TremorAreaChart
                  data={d.serieTicket}
                  index="fecha"
                  categories={[
                    {
                      key: "ticketPromedio",
                      label: "Promedio",
                      color: "var(--brand-graphite)",
                    },
                    {
                      key: "ticketMediana",
                      label: "Mediana",
                      color: "var(--accent)",
                      dashed: true,
                    },
                  ]}
                  valueFormatter={money}
                  axisFormatter={short}
                  labelFormatter={date}
                  tickFormatter={axisDate}
                  label="Ticket promedio y mediana por período"
                />
              </div>
              <p className={styles.cardNote}>
                La mediana representa la orden del medio. Si el promedio queda
                muy por encima, unas pocas órdenes de mayor importe pueden estar
                elevándolo.
              </p>
              <DataDetails title="Ver datos del ticket">
                <table className={shared.table} aria-label="Datos del ticket">
                  <thead>
                    <tr>
                      <th scope="col">Período</th>
                      <th scope="col">Órdenes</th>
                      <th scope="col">Promedio</th>
                      <th scope="col">Mediana</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.serieTicket.map((p) => (
                      <tr key={p.fecha}>
                        <th scope="row">{date(p.fecha)}</th>
                        <td>{numero(p.ordenes)}</td>
                        <td>{money(p.ticketPromedio)}<IvaReference value={p.ticketPromedioConIva} /></td>
                        <td>{money(p.ticketMediana)}<IvaReference value={p.ticketMedianaConIva} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </DataDetails>
            </>
          ) : (
            <NoData
              title="Sin órdenes para calcular el ticket"
              description="El promedio y la mediana se muestran cuando hay órdenes emitidas en el período."
            />
          )}
        </ReportCard>

      </div>
      <ReportCard
        title="Estacionalidad por categoría"
        description="Ventas por mes · últimos 12 meses hasta el cierre del rango · sin IVA"
      >
        <Seasonality cells={d.estacionalidad} />
      </ReportCard>
      <div className={styles.rankings}>
        <ReportCard
          title="Clientes principales"
          description="Ordenados por ventas del período · sin IVA"
        >
          <Ranking rows={d.rankingClientes} label="Clientes principales" />
        </ReportCard>
        <ReportCard
          title="Ranking de vendedores"
          description="Ventas atribuidas por vendedor · sin IVA"
        >
          <Ranking rows={d.rankingVendedores} label="Ranking de vendedores" />
        </ReportCard>
      </div>
      <ReportCard
        title="Clientes dormidos"
        description="Clientes recurrentes que dejaron de comprar · situación actual, independiente del rango"
        action={
          <HistoryIcon className={shared.headerIcon} aria-hidden="true" />
        }
      >
        {d.dormidos.length ? (
          <div className={shared.tableScroll}>
            <table className={shared.table} aria-label="Clientes dormidos">
              <thead>
                <tr>
                  <th scope="col">Cliente</th>
                  <th scope="col">Última compra</th>
                  <th scope="col">Sin comprar</th>
                  <th scope="col">Órdenes históricas</th>
                </tr>
              </thead>
              <tbody>
                {d.dormidos.map((c) => (
                  <tr key={c.clienteId ?? c.cliente}>
                    <th scope="row">{c.cliente}</th>
                    <td>{fechaDelReporte(c.ultimaCompra, "dia", true)}</td>
                    <td>
                      <span className={styles.inactiveDays}>
                        {numero(c.diasSinComprar)} días
                      </span>
                    </td>
                    <td>{numero(c.historico)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <NoData
            title="Sin clientes dormidos identificados"
            description="No hay clientes recurrentes que cumplan el criterio de inactividad actual."
          />
        )}
      </ReportCard>
      <ReportSource meta={d.meta} />
    </div>
  );
}
