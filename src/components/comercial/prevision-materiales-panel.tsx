"use client";
import { AvisoInicioInventario } from "../inventario/aviso-inicio-inventario";
import { PackageSearch, RefreshCw } from "lucide-react";
import { ActionButton } from "@/components/design-system/action-button";
import { cantidadDeMaterial } from "@/components/inventario/stock-conversion-fields";
import type { PrevisionMateriales } from "@/lib/prevision-materiales";
import styles from "./materiales-orden.module.css";
const fecha = (v: string) => v.split("-").reverse().join("/");
const numero = (v: number | null) =>
  v === null
    ? "Por revisar"
    : new Intl.NumberFormat("es-AR", { maximumFractionDigits: 8 }).format(v);
export function PrevisionMaterialesPanel({
  data,
  error,
  loading,
  onRefresh,
  entregasDistribuidas = false,
  expandido = false,
  sinVincular = [],
}: {
  data: PrevisionMateriales | null;
  error: string | null;
  loading: boolean;
  onRefresh: () => void;
  entregasDistribuidas?: boolean;
  expandido?: boolean;
  sinVincular?: string[];
}) {
  if (data?.estado === "no_incluido" && !error) return null;
  if (data?.estado === "inicio_sin_stock" && !error && !loading)
    return <AvisoInicioInventario />;
  const vacio = data?.estado === "disponible" && !data.materiales.length;
  const estadoDisponible = sinVincular.length
    ? vacio ? "Stock sin verificar" : "Stock verificado parcialmente"
    : vacio ? "Sin materiales requeridos" : "Materiales disponibles";
  const titulo = loading
    ? "Consultando materiales…"
    : error
      ? "Disponibilidad sin verificar"
      : data?.estado === "inicio_sin_stock"
        ? "Modo de inicio · stock sin verificar"
        : data?.estado === "sin_control"
          ? "Stock sin control activo"
          : data?.estado === "disponible"
            ? estadoDisponible
            : data?.estado === "por_confirmar"
              ? "Entrega por confirmar"
              : "Requiere abastecimiento";
  return (
    <section className={styles.panel} aria-label="Materiales antes de emitir">
      <div className={styles.header}>
        <div>
          <h2>
            <PackageSearch />
            {titulo}
          </h2>
          <p>
            {error ||
              (loading
                ? "La fecha sugerida se actualizará al terminar la consulta."
                : data?.estado === "inicio_sin_stock"
                  ? "Podés cotizar y emitir. La fecha considera el taller, sin esperar compras. Los costos de materiales se mantienen; no se reservan ni descuentan existencias."
                  : data?.estado === "sin_control"
                    ? "La fecha se calcula sólo con la producción. Activá el control en Stock para verificar materiales."
                    : data?.estado === "disponible"
                      ? vacio
                      ? "La cotización no informa insumos vinculados al inventario."
                      : sinVincular.length
                        ? "El stock alcanza para los insumos identificados en la tabla."
                        : data.modoReserva === "AL_EMITIR"
                        ? "El stock libre alcanza para esta cotización. Se volverá a verificar y reservar al emitir."
                        : data.modoReserva === "MANUAL"
                          ? "El stock libre alcanza para esta cotización. El control de esta empresa usa reservas manuales."
                          : "El stock libre alcanza para esta cotización. Esta consulta no reserva materiales."
                      : data?.estado === "por_confirmar" || !data?.disponibleDesde
                        ? "Podés cotizar. Antes de comprometer la entrega, confirmá la reposición de los faltantes."
                        : `Materiales previstos para el ${fecha(data?.disponibleDesde ?? "")}. ${entregasDistribuidas ? "Revisá las fechas de las entregas distribuidas teniendo en cuenta esta reposición." : "La entrega sugerida incluye esta espera y la producción."}`)}
          </p>
          {sinVincular.length > 0 && (
            <p role="status">
              <strong>Sin insumos vinculados · {sinVincular.join(", ")}.</strong>{" "}
              El costo manual no reserva stock. Confirmá si estos trabajos requieren materiales.
            </p>
          )}
        </div>
        <ActionButton
          variant="outline"
          isDisabled={loading}
          onPress={onRefresh}
        >
          <RefreshCw />
          Actualizar
        </ActionButton>
      </div>
      {data && !vacio &&
        data.estado !== "sin_control" &&
        data.estado !== "inicio_sin_stock" && (
          <details className={styles.calculation} open={expandido}>
            <summary>
              {data.materiales.length} {data.materiales.length === 1 ? "material" : "materiales"} · Ver disponibilidad y
              reposición
            </summary>
            <div className={styles.stockTableWrap}>
              <table className={styles.stockTable}>
                <thead>
                  <tr>
                    <th>Material</th>
                    <th>Necesario</th>
                    <th>Reservado</th>
                    <th>Libre hoy</th>
                    <th>Faltante</th>
                    <th>Reposición prevista</th>
                  </tr>
                </thead>
                <tbody>
                  {data.materiales.map((m) => (
                    <tr key={m.varianteId}>
                      <td>
                        <strong>{m.nombre}</strong>
                        {m.motivo && <small>{m.motivo}</small>}
                      </td>
                      <td>
                        {cantidadDeMaterial(m.necesario, m.unidad)}
                      </td>
                      <td>{m.reservado == null ? "—" : numero(m.reservado)}</td>
                      <td>{numero(m.libre)}</td>
                      <td>{numero(m.faltante)}</td>
                      <td>
                        {!m.fuentes.length
                          ? m.revisar
                            ? "Por confirmar"
                            : "Disponible"
                          : m.fuentes.map((f, i) => (
                              <div key={i}>
                                {numero(f.cantidad)} ·{" "}
                                {f.fecha
                                  ? fecha(f.fecha)
                                  : "Fecha por confirmar"}
                                <small>
                                  {f.compraNumero
                                    ? `OC ${f.compraNumero} · `
                                    : ""}
                                  {f.proveedor ?? "Proveedor por definir"} ·{" "}
                                  {f.tipo === "compra_confirmada"
                                    ? "Fecha confirmada"
                                    : f.tipo === "plazo_proveedor"
                                      ? "Plazo habitual"
                                      : f.tipo === "compra_estimada"
                                        ? "Fecha estimada"
                                        : "Revisar reposición"}
                                </small>
                              </div>
                            ))}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.materiales.length > 0 && <p className={styles.footer}>El stock libre ya descuenta lo reservado para otras órdenes en cada ubicación.</p>}
            {data.pendientes > 0 && (
              <p className={styles.footer}>
                {data.pendientes} partes del cálculo requieren revisar sus
                materiales.
              </p>
            )}
          </details>
        )}
      {data && ["requiere_compra", "por_confirmar"].includes(data.estado) && (
        <p className={styles.footer}>
          Supone solicitar el faltante hoy ({fecha(data.fechaPedidoSupuesto)}).
          La producción se proyecta después del día de recepción, con la carga y
          el calendario del taller. Esta consulta no reserva materiales ni
          genera compras. Las fechas elegidas a mano o distribuidas se conservan
          y requieren revisión.
        </p>
      )}
    </section>
  );
}
