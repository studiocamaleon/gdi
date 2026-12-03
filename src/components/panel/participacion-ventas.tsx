"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useConfigRegional } from "@/components/navigation/config-regional-provider";
import { formatearMoneda } from "@/lib/moneda";
import {
  getVentasPorProducto,
  type MetaPanel,
  type PaginaVentasProducto,
  type ParticipacionVentaPanel,
} from "@/lib/panel-api";
import { cn } from "@/lib/utils";
import { IvaReference, NoData } from "./reportes-ui";
import shared from "./reportes.module.css";
import styles from "./reporte-comercial.module.css";

type Fila = ParticipacionVentaPanel & {
  clave?: string;
  codigo?: string;
  ordenes?: { cantidad: number; pct: number };
};
const porcentaje = (n: number) =>
  `${n.toLocaleString("es-AR", { maximumFractionDigits: 2 })}%`;

export function TablaParticipacion({
  filas,
  dimension,
  label,
}: {
  filas: Fila[];
  dimension: string;
  label: string;
}) {
  const { moneda } = useConfigRegional();
  if (!filas.length)
    return (
      <NoData
        title="Sin ventas para distribuir"
        description="No hay ventas registradas en el período seleccionado."
      />
    );
  const conOrdenes = filas[0].ordenes !== undefined;
  return (
    <div className={shared.tableScroll}>
      <table className={cn(shared.table, styles.mixTable)} aria-label={label}>
        <thead>
          <tr>
            <th scope="col">{dimension}</th>
            <th scope="col">% de ventas</th>
            {conOrdenes && <th scope="col">OT</th>}
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => {
            const pct = f.pct == null ? "—" : porcentaje(f.pct);
            const monto = formatearMoneda(f.monto, moneda);
            return (
              <tr key={f.clave ?? f.nombre}>
                <th
                  scope="row"
                  data-reporte-exportar={[f.nombre, f.codigo]
                    .filter(Boolean)
                    .join(" · ")}
                >
                  {f.nombre}
                  {f.codigo && (
                    <small className={styles.codigo}>{f.codigo}</small>
                  )}
                  {f.pct != null && (
                    <div className={shared.rankTrack} aria-hidden="true">
                      <span
                        style={{
                          width: `${Math.max(0, Math.min(100, f.pct))}%`,
                        }}
                      />
                    </div>
                  )}
                </th>
                <td
                  data-reporte-exportar={`${pct} · ${monto} sin IVA${f.montoConIva == null ? "" : " · " + formatearMoneda(f.montoConIva, moneda) + " con IVA"}`}
                >
                  <strong>{pct}</strong>
                  <small>{monto}</small>
                  <IvaReference value={f.montoConIva} />
                </td>
                {f.ordenes && (
                  <td
                    data-reporte-exportar={`${f.ordenes.cantidad} · ${porcentaje(f.ordenes.pct)} de las OT`}
                  >
                    <strong>{f.ordenes.cantidad.toLocaleString("es-AR")}</strong>
                    <small>{porcentaje(f.ordenes.pct)} de las OT</small>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
      {filas[0].pct == null && (
        <p className={styles.cardNote}>
          Las ventas netas del período suman cero. No hay una base para calcular
          los porcentajes.
        </p>
      )}
    </div>
  );
}

function PaginaProductos({
  rango,
  buscar,
  pagina,
  cambiarPagina,
}: {
  rango: MetaPanel["rango"];
  buscar: string;
  pagina: number;
  cambiarPagina: (pagina: number) => void;
}) {
  const [datos, setDatos] = useState<PaginaVentasProducto>();
  const [error, setError] = useState(false);
  const [intento, setIntento] = useState(0);
  const { desde, hasta } = rango;
  useEffect(() => {
    const control = new AbortController();
    getVentasPorProducto({ desde, hasta }, pagina, buscar, control.signal)
      .then((res) => {
        if (!control.signal.aborted) setDatos(res);
      })
      .catch(() => {
        if (!control.signal.aborted) setError(true);
      });
    return () => control.abort();
  }, [desde, hasta, pagina, buscar, intento]);

  if (error)
    return (
      <div className={styles.controles}>
        <span role="alert">No se pudo cargar el ranking.</span>
        <Button
          variant="outline"
          onClick={() => {
            setError(false);
            setIntento((i) => i + 1);
          }}
        >
          Reintentar
        </Button>
      </div>
    );
  if (!datos)
    return (
      <p className={styles.cardNote} role="status">
        Cargando ventas por producto…
      </p>
    );
  return (
    <>
      {!datos.filas.length && buscar ? (
        <p className={styles.cardNote} role="status">
          Ningún producto vendido coincide con la búsqueda.
        </p>
      ) : (
        <TablaParticipacion
          filas={datos.filas}
          dimension="Producto"
          label="Ventas por producto"
        />
      )}
      {(pagina > 1 || datos.hayMas) && (
        <nav aria-label="Páginas de productos" className={styles.controles}>
          <Button
            variant="outline"
            disabled={pagina === 1}
            onClick={() => cambiarPagina(pagina - 1)}
          >
            Anterior
          </Button>
          <span>Página {pagina}</span>
          <Button
            variant="outline"
            disabled={!datos.hayMas}
            onClick={() => cambiarPagina(pagina + 1)}
          >
            Siguiente
          </Button>
        </nav>
      )}
    </>
  );
}

export function VentasPorProducto({ rango }: { rango: MetaPanel["rango"] }) {
  const [texto, setTexto] = useState("");
  const [buscar, setBuscar] = useState("");
  const [pagina, setPagina] = useState(1);
  function filtrar(valor: string) {
    setBuscar(valor.trim());
    setPagina(1);
  }
  return (
    <>
      <form
        role="search"
        aria-label="Buscar en ventas por producto"
        className={styles.controles}
        onSubmit={(e) => {
          e.preventDefault();
          filtrar(texto);
        }}
      >
        <Input
          type="search"
          maxLength={160}
          aria-label="Nombre o código del producto"
          placeholder="Nombre o código del producto"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
        <Button type="submit" variant="outline">
          Buscar
        </Button>
        {buscar && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setTexto("");
              filtrar("");
            }}
          >
            Limpiar
          </Button>
        )}
      </form>
      <PaginaProductos
        key={JSON.stringify([buscar, pagina])}
        rango={rango}
        buscar={buscar}
        pagina={pagina}
        cambiarPagina={setPagina}
      />
    </>
  );
}
