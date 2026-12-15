import type { ResultadoSimulacion } from "./flujo-produccion";
import type { TallerPrevisto } from "./produccion-prevista";
import { motivoSinEstacion, resolverEstacionDePaso, type TableroItemData } from "./tablero-produccion";

export type AvisoCapacidad = {
  motivo: string;
  accion: string;
  cantidad: number;
  productoId?: string;
  paso?: string;
  pasoId?: string;
  numero?: string;
};

// Una incidencia de otra orden sólo sale del worker con identidad si la
// sesión tiene permiso y el servidor envió su número. En otro caso se agrupa.
export function diagnosticarCapacidad(
  taller: TallerPrevisto,
  items: TableroItemData[],
  resultado: ResultadoSimulacion,
  propios: Set<string>,
  verDetalle: boolean,
) {
  const traza = new Map(resultado.traza.map((t) => [t.pasoId, t]));
  const avisos = new Map<string, AvisoCapacidad>();
  for (const item of items) {
    const eta = resultado.porItem.get(item.id);
    if (eta?.finEstimado && !eta.parcial && !eta.sinEstimar && !eta.asumeDesbloqueo) continue;
    const propio = propios.has(item.id);
    const visible = propio || (verDetalle && !!item.ordenNumero);
    for (const paso of item.pasos) {
      if (paso.estado === "hecho") continue;
      const t = traza.get(paso.id);
      const agregar = (motivo: string, accion: string) => {
        const key = JSON.stringify([visible ? paso.id : null, motivo, accion]);
        const previo = avisos.get(key);
        if (previo) {
          previo.cantidad++;
          return;
        }
        avisos.set(key, {
          motivo,
          accion,
          cantidad: 1,
          ...(visible ? { paso: paso.nombre } : {}),
          ...(propio
            ? { productoId: item.id }
            : visible
              ? { pasoId: paso.id, numero: item.ordenNumero }
              : {}),
        });
      };
      if (paso.estado === "bloqueado")
        agregar(
          "Paso bloqueado",
          "La simulación supone que se libera ahora. Confirmá cuándo puede continuar.",
        );
      if (t && !t.parcial) continue;
      const motivo = motivoSinEstacion(taller.estaciones, paso);
      if (motivo) {
        agregar("Sin estación", motivo);
      } else if (!t) {
        const sinTiempo =
          paso.tipoEjecucion === "interno" &&
          paso.duracionEstimadaMin == null &&
          !taller.medianas.has(paso.familiaCodigo);
        agregar(
          sinTiempo ? "Sin duración" : "Sin horario",
          sinTiempo
            ? "Completá el tiempo de la operación o revisá la mediana de la familia."
            : visible && eta?.motivoSinEstimar
              ? eta.motivoSinEstimar
              : "Revisá la disponibilidad del recurso y las dependencias de este paso.",
        );
      } else if (!resolverEstacionDePaso(taller.estaciones, paso)?.calendario) {
        agregar(
          "Calendario supuesto",
          "Configurá los horarios de la estación. Se usó el calendario por defecto.",
        );
      } else {
        agregar(
          "Capacidad por confirmar",
          "Revisá el equipo, el personal habilitado y los minutos de atención de esta operación.",
        );
      }
    }
  }
  return [...avisos.values()].sort((a, b) => Number(!!b.productoId) - Number(!!a.productoId));
}
