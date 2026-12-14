"use client";

import type { LotesOrden } from "./use-lotes-orden";
import { marcaLoteOT, type PlanLoteOT } from "../../../apps/api/src/ordenes-trabajo/lote-orden";
import { duracionTaller } from "@/lib/produccion-prevista";
import { useMemo, useState } from "react";
import { ArrowRight, Boxes, ChevronDown, Grid2X2, Layers, TriangleAlert } from "lucide-react";
import { ActionButton } from "@/components/design-system/action-button";
import { cantidadDeMaterial } from "@/components/inventario/stock-conversion-fields";
import { NestingViewer } from "@/components/nesting/nesting-viewer";
import { placementAreaMm2 } from "@/components/nesting/nesting-canvas";
import { usePuede } from "@/components/navigation/permisos-provider";
import { useConfigRegional } from "@/components/navigation/config-regional-provider";
import { formatearMoneda } from "@/lib/moneda";
import type { EconomiaMateriales } from "@/lib/economia-aprovechamiento";
import type { PropuestaItem } from "@/lib/propuestas";
import type { NestingViewerInput } from "@/lib/productos-servicios-api";
import {
  balanceAcomodo,
  gruposCompatibles,
  productoDeOrigen,
  vistasMateriales,
  type FuenteMaterial,
  type VistaMaterial,
} from "@/lib/aprovechamiento-orden";
import {
  reposicionTardia,
  type MaterialesCotizados,
  type PrevisionMateriales,
} from "@/lib/prevision-materiales";
import { formatFechaOrden } from "@/lib/ordenes-trabajo";
import s from "./materiales-previstos.module.css";

const numero = (n: number, digitos = 4) =>
  n.toLocaleString("es-AR", { maximumFractionDigits: digitos });
const consumo = (n: number, rollo: boolean) =>
  `${numero(n, 6)} ${rollo ? "m lineales" : n === 1 ? "hoja o placa" : "hojas o placas"}`;
const superficie = (n: number) => (n > 0 && n < 0.0001 ? "< 0,0001 m²" : `${numero(n)} m²`);
type Grupo = ReturnType<typeof gruposCompatibles>[number];
type Props = {
  lotes?: LotesOrden;
  items: PropuestaItem[];
  materiales: MaterialesCotizados;
  stock: PrevisionMateriales | null;
  entregas: { id: string; fecha?: string; primeraParcial?: string }[];
  fuentes: (item: PropuestaItem) => FuenteMaterial[];
  onProducto: (id: string) => void;
  conStock: boolean;
  economia?: EconomiaMateriales | null;
};

function Reparto({ plan, items }: { plan: PlanLoteOT; items: PropuestaItem[] }) {
  const { moneda } = useConfigRegional();
  return (
    <div>
      {plan.lote.participantes.map((parte, i) => (
        <small key={parte.componenteCodigo}>
          <strong>{parte.componenteCodigo} · {items[plan.lineas[i].indice].productoNombre}</strong>
          {" · "}{parte.piezas.length} {parte.piezas.length === 1 ? "pieza" : "piezas"}
          {" · "}{numero(parte.porcentajeAsignacion)} % del soporte
          {" · "}Costo del producto {formatearMoneda(plan.lineas[i].costos.total, moneda)}
        </small>
      ))}
      <p>
        Ahorro total <strong>{formatearMoneda(plan.ahorro, moneda)}</strong>
        {" · "}Tiempo de taller {duracionTaller(plan.minutosAntes)} → {duracionTaller(plan.lote.duracionEstimadaMin)}
        {" · "}El precio de venta se mantiene.
      </p>
    </div>
  );
}

function SimularGrupo({ grupo, oportunidad, lotes }: {
  lotes?: LotesOrden;
  grupo: Grupo;
  oportunidad?: EconomiaMateriales["oportunidades"][number];
}) {
  const { moneda } = useConfigRegional();
  const [estado, setEstado] = useState<{ grupo: Grupo; resultado?: NestingViewerInput | null; plan?: PlanLoteOT; error?: string }>();
  const actual = estado?.grupo === grupo ? estado : undefined;
  const resultado = actual?.resultado;
  const ocupado = !!actual && resultado === undefined;
  const rollo = grupo.soporte.altoMm === null;
  const comparar = async () => {
    const calculo = lotes?.editable ? lotes.simular(grupo.vistas) : undefined;
    const plano = calculo?.plan?.lote.nestingResult ?? oportunidad?.plano;
    if (plano) {
      setEstado({ grupo, ...calculo, resultado: plano as NestingViewerInput });
      return;
    }
    setEstado({ grupo });
    try {
      const { acomodarRectangulos } =
        await import("../../../apps/api/src/trabajos-medida/acomodo-rectangular");
      setEstado({ grupo, ...calculo, resultado: acomodarRectangulos(grupo.piezas, grupo.soporte) });
    } catch {
      setEstado({ grupo, resultado: null });
    }
  };
  const diferencia = resultado ? Number((grupo.separado - resultado.cantidadCalculada).toFixed(6)) : 0;
  return (
    <div className={s.simulacion}>
      <div className={s.linea}>
        <div>
          <strong>{grupo.vistas[0].nombre}</strong>
          <small>{grupo.vistas.map((v) => v.item.productoNombre).join(" · ")}</small>
        </div>
        <ActionButton
          variant="outline"
          size="sm"
          isDisabled={ocupado}
          onPress={() => (resultado ? setEstado(undefined) : comparar())}
        >
          <Layers />
          {ocupado ? "Calculando…" : resultado ? "Cerrar comparación" : "Simular juntos"}
        </ActionButton>
      </div>
      {resultado === null && (
        <p role="status">
          No se pudo obtener un acomodo conjunto válido. Se conservan los individuales.
        </p>
      )}
      {resultado && (
        <>
          <div className={s.metricas}>
            <span>
              Por separado <strong>{consumo(grupo.separado, rollo)}</strong>
            </span>
            <span>
              En conjunto <strong>{consumo(resultado.cantidadCalculada, rollo)}</strong>
            </span>
            <span>
              {diferencia > 0 ? "Ahorro posible" : diferencia < 0 ? "Consumo adicional" : "Diferencia"}{" "}
              <strong>{consumo(Math.abs(diferencia), rollo)}</strong>
            </span>
          </div>
          {oportunidad && (
            <p>
              Ahorro potencial de material <strong>{formatearMoneda(oportunidad.ahorro, moneda)}</strong>
              {" · "}Por separado {formatearMoneda(oportunidad.separado, moneda)}
              {" · "}Juntos {formatearMoneda(oportunidad.combinado, moneda)}
            </p>
          )}
          {actual?.plan && lotes ? (
            <Reparto plan={actual.plan} items={lotes.items} />
          ) : (
            <p role="status">
              {actual?.error ?? "Simulación geométrica. Verificá orientación, terminaciones y fechas antes de agrupar."}{" "}
              La cotización, el stock y las reservas se mantienen por separado.
            </p>
          )}
          <NestingViewer result={resultado} maxPx={350} />
          {actual?.plan && lotes?.editable && (
            <div className={s.linea}>
              <small>Revisá la orientación y las terminaciones. Al emitir se usará una única operación de taller.</small>
              <ActionButton size="sm" onPress={() => lotes.aplicar(actual.plan!)}>
                <Layers /> Aplicar aprovechamiento
              </ActionButton>
            </div>
          )}
        </>
      )}
    </div>
  );
}

function Disposicion({ vista }: { vista: VistaMaterial }) {
  const [abierto, setAbierto] = useState(false);
  const { n } = vista;
  const balance = useMemo(() => balanceAcomodo(n, placementAreaMm2), [n]);
  const pct = balance?.porcentaje ?? n.aprovechamientoPct;
  const pliegos = n.substrates.reduce((a, p) => a + (p.kind === "sheet" ? p.count : 0), 0);
  const largo = n.substrates.reduce((a, p) => a + (p.kind === "roll" ? p.lengthMm : 0), 0) / 1000;
  return (
    <div className={s.acomodo}>
      <div className={s.linea}>
        <span>
          <strong>{vista.item.productoNombre}</strong> · {vista.paso}
          {n.maquina?.nombre && " · " + n.maquina.nombre}
        </span>
        <ActionButton
          size="sm"
          variant="outline"
          aria-expanded={abierto}
          onPress={() => setAbierto(!abierto)}
        >
          <Grid2X2 />
          {abierto ? "Ocultar gráfico" : "Ver acomodo"}
        </ActionButton>
      </div>
      <div className={s.linea}>
        <span>
          {consumo(pliegos || largo, !pliegos)}
          {vista.copias > 1 && ` por copia · ${vista.copias} copias`}
        </span>
        <strong>
          {Number.isFinite(pct) ? numero(pct, 1) + "% aprovechado" : "Aprovechamiento por revisar"}
          {balance?.patron ? " por pliego" : ""}
        </strong>
      </div>
      {Number.isFinite(pct) && (
        <div className={s.barra} aria-hidden>
          <div style={{ width: `${Math.min(100, Math.max(0, pct))}%` }} />
        </div>
      )}
      {balance && (
        <div className={s.metricas}>
          <span>
            Superficie <strong>{superficie(balance.superficie)}</strong>
          </span>
          <span>
            Área de piezas <strong>{superficie(balance.util)}</strong>
          </span>
          <span>
            Sin ocupar <strong>{superficie(balance.libre)}</strong>
          </span>
        </div>
      )}
      {balance?.patron && (
        <small>Valores del pliego patrón. La última hoja puede quedar incompleta.</small>
      )}
      {n.composicionCompuesta && (
        <small>Acomodo compartido de {n.composicionCompuesta.participantes} componentes.</small>
      )}
      {n.costingPreview?.wasteAreaMm2 != null && (
        <small>Desperdicio incluido en el costo · {superficie(n.costingPreview.wasteAreaMm2)}</small>
      )}
      {abierto && <NestingViewer result={n} copias={vista.copias} maxPx={390} />}
    </div>
  );
}

export function MaterialesPrevistos({
  items,
  materiales,
  stock,
  entregas,
  fuentes,
  onProducto,
  conStock,
  economia,
  lotes,
}: Props) {
  const verMargenes = usePuede("finanzas.ver_margenes");
  const vistas = useMemo(
    () => vistasMateriales(items, fuentes, materiales).filter(v =>
      !v.rutaPasoId || marcaLoteOT(v.item.cotizacion)?.rutaPasoId !== v.rutaPasoId),
    [items, fuentes, materiales],
  );
  const grupos = useMemo(() => gruposCompatibles(vistas), [vistas]);
  const comparables = grupos.filter(
    (g) => !g.vistas.some((v) => entregas.some((e) => e.id === v.item.id && e.primeraParcial)),
  );
  const { necesidades, pendientes } = materiales;
  const otras = vistas.filter((v) => !necesidades.some((m) => m.varianteId === v.varianteId));
  const fechas = new Map(entregas.map((e) => [e.id, e.primeraParcial ?? e.fecha]));
  const disponible = stock?.estado === "requiere_compra" ? stock.disponibleDesde : null;
  const riesgos =
    stock && (stock.estado === "por_confirmar" || stock.estado === "requiere_compra")
      ? items.filter((i) => !i.listoEnMostrador && reposicionTardia(fechas.get(i.id), disponible))
      : [];
  return (
    <section aria-label="Consumo y aprovechamiento" className={s.vista}>
      <div className={s.linea}>
        <h2>
          <Boxes /> Consumo y aprovechamiento
        </h2>
        <span>
          {necesidades.length} {necesidades.length === 1 ? "variante" : "variantes"} · {vistas.length + (lotes?.planes.length ?? 0)}{" "}
          {vistas.length + (lotes?.planes.length ?? 0) === 1 ? "acomodo" : "acomodos"}
        </span>
      </div>
      <p>
        La necesidad física incluye las conversiones a stock. El área sin ocupar puede incluir márgenes
        o recortes reutilizables. El consumo real se registra en taller después de emitir.
      </p>
      {!conStock && (
        <p className={s.aviso}>
          La previsión de stock no está habilitada. Las cantidades se obtienen de la cotización.
        </p>
      )}
      {riesgos.length > 0 && (
        <div className={s.aviso} role="status">
          <strong>
            <TriangleAlert /> Revisá las entregas
          </strong>
          <p>
            {disponible
              ? `La producción se proyecta después del ${formatFechaOrden(disponible)}.`
              : "Falta confirmar el abastecimiento."}{" "}
            El cálculo espera todos los materiales de la orden.
          </p>
          {riesgos.map((i) => (
            <button type="button" key={i.id} onClick={() => onProducto(i.id)}>
              {i.productoNombre} · {formatFechaOrden(fechas.get(i.id)!)} <ArrowRight />
            </button>
          ))}
        </div>
      )}
      {lotes?.aviso && <p className={s.aviso} role="alert">{lotes.aviso}</p>}
      {verMargenes && lotes?.planes.map(plan => (
        <section key={plan.lote.id} className={`${s.bloque} ${s.simulacion}`} aria-label="Aprovechamiento aplicado">
          <div className={s.linea}>
            <div>
              <strong>Aprovechamiento aplicado · {plan.lote.materialNombre}</strong>
              <small>Una operación compartida. Cada producto conserva sus pasos posteriores.</small>
              <small>
                {consumo(plan.separado, plan.lote.nestingResult.unidad === "m_lineales")} →{" "}
                {consumo(plan.lote.nestingResult.cantidadCalculada, plan.lote.nestingResult.unidad === "m_lineales")}
                {" · "}{numero(plan.lote.nestingResult.aprovechamientoPct)} % aprovechado
              </small>
            </div>
            {lotes.editable && (
              <ActionButton variant="outline" size="sm" onPress={() => lotes.deshacer(plan)}>
                Deshacer agrupación
              </ActionButton>
            )}
          </div>
          <Reparto plan={plan} items={items} />
          <NestingViewer result={plan.lote.nestingResult as NestingViewerInput} maxPx={390} />
        </section>
      ))}
      {comparables.length > 0 && (
        <section className={s.bloque}>
          <h3>Posible aprovechamiento conjunto</h3>
          {comparables.map((g) => (
            <SimularGrupo key={g.vistas[0].id} grupo={g} lotes={verMargenes ? lotes : undefined}
              oportunidad={verMargenes ? economia?.oportunidades.find(o => o.id === g.vistas[0].id) : undefined}
            />
          ))}
        </section>
      )}
      {!necesidades.length && !vistas.length && !pendientes.length && (
        <p className={s.aviso}>
          Los productos todavía no tienen insumos vinculados. Para un trabajo a medida, elegí Calcular
          por medidas y vinculá un soporte del inventario.
        </p>
      )}
      {necesidades.map((n, i) => {
        const linea = stock?.materiales.find((m) => m.varianteId === n.varianteId);
        const faltante = linea?.faltante ?? 0;
        const revisar = n.estado === "revisar" || linea?.revisar;
        const mostrar = vistas.filter((v) => v.varianteId === n.varianteId);
        return (
          <details className={s.bloque} key={n.varianteId} open={i === 0 || revisar || faltante > 0}>
            <summary>
              <ChevronDown />
              <div>
                <strong>{n.nombre}</strong>
                <small>
                  {n.origenes.length} {n.origenes.length === 1 ? "uso" : "usos"} ·{" "}
                  {mostrar.length ? "Con aprovechamiento" : "Sin acomodo geométrico"}
                </small>
              </div>
              <div className={s.cantidad}>
                <strong>{cantidadDeMaterial(n.cantidad, n.unidad)}</strong>
                {revisar ? (
                  <small>Revisar unidades</small>
                ) : linea && faltante > 0 ? (
                  <small>Faltante · {cantidadDeMaterial(faltante, linea.unidad)}</small>
                ) : null}
              </div>
            </summary>
            {n.origenes.map((o, j) => {
              const item = productoDeOrigen(o.itemId, items);
              return (
                <div className={s.origen} key={j}>
                  <div>
                    {item ? (
                      <button type="button" onClick={() => onProducto(item.id)}>
                        {o.producto} <ArrowRight />
                      </button>
                    ) : (
                      <strong>{o.producto}</strong>
                    )}
                    <small>
                      {[
                        o.documento,
                        o.paso,
                        o.loteCompartido ? "Lote compartido" : null,
                        o.tipo === "consumible" ? "Consumible" : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                    {o.observacion && <small>{o.observacion}</small>}
                  </div>
                  <div className={s.cantidad}>
                    {cantidadDeMaterial(o.cantidadStock, o.unidadStock)}
                    {(o.cantidadCalculada !== o.cantidadStock ||
                      o.unidadStock !== o.unidadCalculada) && (
                      <small>
                        Calculado · {cantidadDeMaterial(o.cantidadCalculada, o.unidadCalculada)}
                      </small>
                    )}
                  </div>
                </div>
              );
            })}
            {mostrar.map((v) => (
              <Disposicion key={v.id} vista={v} />
            ))}
          </details>
        );
      })}
      {otras.length > 0 && (
        <section className={s.bloque}>
          <h3>Acomodos sin consumo propio identificado</h3>
          {otras.map((v) => (
            <Disposicion key={v.id} vista={v} />
          ))}
        </section>
      )}
      {pendientes.length > 0 && (
        <section className={s.aviso}>
          <strong>Datos para revisar</strong>
          {pendientes.map((p, i) => (
            <p key={i}>{[p.producto, p.paso, p.motivo].filter(Boolean).join(" · ")}</p>
          ))}
        </section>
      )}
    </section>
  );
}
