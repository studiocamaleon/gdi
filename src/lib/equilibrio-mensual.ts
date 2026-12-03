import type { MesEquilibrioPanel } from "./panel-api";
import { fechaDelReporte } from "./reporte-resumen";

export function estadoEquilibrioMes(m: MesEquilibrioPanel) {
  if (m.fijos <= 0) return "Sin gastos fijos vigentes";
  if (!m.primerDia) return "Sin alcanzar al corte";
  return fechaDelReporte(m.primerDia, "dia", true);
}
export function calidadEquilibrioMes(m: MesEquilibrioPanel) {
  if (!m.itemsEstimados) return "";
  return `Estimado · ${m.itemsEstimados} de ${m.items} ítems con costos estimados o incompletos`;
}
