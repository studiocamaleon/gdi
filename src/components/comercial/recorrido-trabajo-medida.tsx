import { Fragment } from "react";
import { ArrowRightIcon, WorkflowIcon } from "lucide-react";
import { LienzoRutaProduccion } from "@/components/productos-servicios/lienzo-ruta-produccion";
import grafico from "@/components/productos-servicios/ruta-workflow-editor.module.css";
import { opcionalesActivadosEfectivos } from "@/lib/arrastre-opcionales";
import { completarEstadosPasosContexto } from "@/lib/estado-pasos-cotizador";
import { evaluarJsonLogicBoolean } from "@/lib/json-logic";
import type {
  OperacionMedida,
  OpcionesMedida,
  PasoMedida,
  RutaMedida,
  TrabajoMedidaInput,
} from "@/lib/trabajos-medida-api";

export function operacionDesdePaso(
  p: PasoMedida,
  origen: NonNullable<OperacionMedida["origen"]>,
  opciones: OpcionesMedida,
): OperacionMedida {
  return {
    clave: crypto.randomUUID(),
    nombre: p.nombre,
    familiaCodigo: p.familiaCodigo,
    origen,
    ...(origen !== "TALLER" ? { pasoOrigenId: p.id } : {}),
    maquinaId: p.maquinaId ?? null,
    centroCostoId:
      opciones.maquinas.find((m) => m.id === p.maquinaId)
        ?.centroCostoPrincipalId ??
      p.centroCostoId ??
      null,
    horas: p.horas ?? null,
    ...(p.modoActivacion === "OPCIONAL" ? { elegido: false } : {}),
  };
}

export function recorridoMedida(
  input: TrabajoMedidaInput,
  opciones: OpcionesMedida | null,
  receta: RutaMedida | null,
) {
  const ruta = opciones?.rutas.find((r) => r.id === input.rutaOrigenId);
  const filas = input.operaciones.map((o) => {
    const def =
      o.origen === "PRODUCTO"
        ? receta?.pasos.find((p) => p.id === o.pasoOrigenId)
        : o.origen === "RUTA"
          ? (ruta?.pasos.find((p) => p.id === o.pasoOrigenId) ??
            opciones?.taller?.find((p) => p.id === o.familiaCodigo))
          : o.origen === "TALLER"
            ? opciones?.taller?.find((p) => p.id === o.familiaCodigo)
            : undefined;
    return {
      o,
      def,
      id: o.clave,
      rutaPasoId: o.origen === "PRODUCTO" ? o.pasoOrigenId! : o.clave,
      modoActivacion: def?.modoActivacion ?? "OBLIGATORIO",
      requiereRutaPasoIds: def?.requiereRutaPasoIds,
      condicionActivacionJson: def?.condicionActivacionJson,
    };
  });
  const elegidos = Object.fromEntries(
    filas.map(({ o }) => [o.clave, !!o.elegido]),
  );
  const efectivos = opcionalesActivadosEfectivos(filas, elegidos);
  const ctx = {
    cantidad: input.cantidad,
    unidad: input.unidad,
    opcionalesActivados: efectivos,
  };
  completarEstadosPasosContexto(filas, ctx, efectivos);
  return filas.map((f) => ({
    ...f,
    activo:
      f.modoActivacion === "OPCIONAL"
        ? !!efectivos[f.id]
        : f.modoActivacion === "CONDICIONAL"
          ? evaluarJsonLogicBoolean(f.condicionActivacionJson, ctx, false)
          : f.modoActivacion === "OBLIGATORIO",
  }));
}

export function RecorridoTrabajoMedida({
  filas,
  seleccion,
  seleccionar,
  estaciones,
}: {
  filas: ReturnType<typeof recorridoMedida>;
  seleccion?: string;
  seleccionar: (id: string) => void;
  estaciones: OpcionesMedida["estaciones"];
}) {
  if (!filas.length) return null;
  return (
    <LienzoRutaProduccion compacto>
      {filas.map(({ o, modoActivacion, activo }, i) => (
        <Fragment key={o.clave}>
          <ArrowRightIcon aria-hidden className={grafico.conector} />
          <div className={grafico.moment}>
            <div className={grafico.momentHead}>
              <span>Paso {i + 1}</span>
              <b>
                {modoActivacion === "OPCIONAL"
                  ? activo
                    ? "Opcional activo"
                    : "Opcional apagado"
                  : modoActivacion === "CONDICIONAL"
                    ? "Condicional"
                    : modoActivacion === "NO_EJECUTAR"
                      ? "Omitido"
                      : "Obligatorio"}
              </b>
            </div>
            <div className={grafico.nodes}>
              <button
                type="button"
                aria-pressed={seleccion === o.clave}
                aria-label={`Configurar paso ${i + 1} · ${o.nombre || "Sin nombre"}`}
                className={`${grafico.node} ${grafico.paso}`}
                onClick={() => seleccionar(o.clave)}
              >
                <span className={grafico.nodeIcon}>
                  <WorkflowIcon />
                </span>
                <span className={grafico.nodeCopy}>
                  <strong>{o.nombre || "Paso manual"}</strong>
                  <small>
                    {o.origen === "PRODUCTO"
                      ? "Producto"
                      : o.origen === "RUTA"
                        ? "Ruta"
                        : o.origen === "TALLER"
                          ? "Taller"
                          : "Manual"}{" "}
                    ·{" "}
                    {estaciones.find((e) => e.id === o.estacionId)?.nombre ??
                      (o.origen ||
                      (!o.estacionId && o.familiaCodigo !== "trabajo_manual")
                        ? "Estación del paso"
                        : "Estación manual")}{" "}
                    ·{" "}
                    {activo
                      ? o.horas == null
                        ? "Sin estimar"
                        : `${o.horas} h`
                      : "Inactivo"}
                  </small>
                </span>
              </button>
            </div>
          </div>
        </Fragment>
      ))}
      <ArrowRightIcon aria-hidden className={grafico.conector} />
    </LienzoRutaProduccion>
  );
}
