import {
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  Info,
  TriangleAlert,
} from "lucide-react";
import type { AvisoOrden } from "./revision-orden";
import s from "./revision-orden.module.css";

const iconos = { error: CircleAlert, advertencia: TriangleAlert, info: Info };
const niveles = {
  error: "Para emitir",
  advertencia: "Revisar",
  info: "Información",
};

export function RevisionOrdenPanel({
  avisos,
  cantidad,
  canal,
  esperando,
  margen,
  tiempo,
  pago,
  onIr,
}: {
  avisos: AvisoOrden[];
  cantidad: number;
  canal?: string;
  esperando: boolean;
  margen?: string;
  tiempo?: string;
  pago?: string;
  onIr: (aviso: AvisoOrden) => void;
}) {
  const pendientes = avisos.filter((a) => a.nivel === "error").length;
  return (
    <section className={s.revision} aria-label="Revisión antes de emitir">
      <div className={s.titulo} aria-live="polite">
        <h3>Antes de emitir</h3>
        {pendientes > 0 ? (
          <span className={s.error}>
            {pendientes} {pendientes === 1 ? "requisito" : "requisitos"}
          </span>
        ) : esperando ? (
          <span className={s.info}>Calculando…</span>
        ) : (
          <span className={s.listo}>
            <CheckCircle2 /> Sin bloqueos
          </span>
        )}
      </div>
      {cantidad > 0 && (
        <div className={s.detalles}>
          {cantidad} {cantidad === 1 ? "producto" : "productos"}
          {canal && ` · ${canal}`}
        </div>
      )}
      {avisos.map((aviso) => {
        const Icono = iconos[aviso.nivel];
        return (
          <button
            key={aviso.texto}
            type="button"
            className={s.fila}
            onClick={() => onIr(aviso)}
          >
            <Icono aria-hidden className={s[aviso.nivel]} />
            <span>
              <span className="sr-only">{niveles[aviso.nivel]} · </span>
              {aviso.texto}
            </span>
            <ChevronRight aria-hidden />
          </button>
        );
      })}
      {tiempo && (
        <button
          type="button"
          className={s.dato}
          onClick={() => onIr({ nivel: "info", tab: "produccion", texto: "Ver producción" })}
        >
          Tiempo de taller {tiempo}
          <ChevronRight aria-hidden />
        </button>
      )}
      {margen && (
        <button
          type="button"
          className={s.dato}
          onClick={() =>
            onIr({ nivel: "info", tab: "costos", texto: "Ver costos" })
          }
        >
          <span>Margen {margen}</span>
          <ChevronRight aria-hidden />
        </button>
      )}
      {pago && (
        <button
          type="button"
          className={s.dato}
          onClick={() => onIr({ nivel: "info", tab: "pagos", texto: pago })}
        >
          {pago}
          <ChevronRight aria-hidden />
        </button>
      )}
    </section>
  );
}
