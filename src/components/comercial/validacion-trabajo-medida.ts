import type {
  TrabajoMedidaInput,
  OpcionesMedida,
  OperacionMedida,
} from "@/lib/trabajos-medida-api";
import type { recorridoMedida } from "./recorrido-trabajo-medida";

export function validarTrabajoMedida(
  input: TrabajoMedidaInput,
  opciones: OpcionesMedida | null,
  filas: ReturnType<typeof recorridoMedida>,
  esPasoDeRuta: (o: OperacionMedida) => boolean,
) {
  const activas = filas.filter((f) => f.activo);
  const sinEstacion = filas.findIndex(
    (f) => f.activo && !esPasoDeRuta(f.o) && !f.o.estacionId,
  );
  const problemaRuta = !filas.length
    ? "Elegí una ruta de producción o agregá al menos un paso manual con estación."
    : !activas.length
      ? "Activá al menos un paso de producción."
      : sinEstacion >= 0
        ? `Elegí la estación del paso ${sinEstacion + 1}.`
        : "";
  const pendientes: Array<{ id: string; mensaje: string; paso?: string }> = [];
  if (!input.nombre.trim())
    pendientes.push({
      id: "medida-nombre",
      mensaje: "Ingresá el nombre del trabajo.",
    });
  if (
    !Number.isFinite(input.cantidad) ||
    input.cantidad < 0.01 ||
    input.cantidad > 1e7 ||
    Math.abs(input.cantidad * 100 - Math.round(input.cantidad * 100)) > 0.000001
  )
    pendientes.push({
      id: "medida-cantidad",
      mensaje:
        "Ingresá una cantidad entre 0,01 y 10.000.000 con hasta dos decimales.",
    });
  if (
    input.costos.modo === "TOTAL" &&
    !(
      Number.isFinite(input.costos.totalEstimado) &&
      input.costos.totalEstimado! >= 0 &&
      input.costos.totalEstimado! <= 1e10
    )
  )
    pendientes.push({
      id: "medida-costo-total",
      mensaje:
        "Ingresá el costo total aproximado del trabajo, entre 0 y 10.000.000.000.",
    });
  if (input.costos.modo !== "TOTAL")
    input.costos.otros.forEach((g, i) => {
      if (!g.nombre.trim())
        pendientes.push({
          id: `gasto-${i}`,
          mensaje: `Ingresá el nombre del costo manual ${i + 1}.`,
        });
      if (!Number.isFinite(g.costo) || g.costo < 0 || g.costo > 1e10)
        pendientes.push({
          id: `importe-${i}`,
          mensaje: `Revisá el importe del costo manual ${i + 1}.`,
        });
    });
  if (input.operaciones.length > 60)
    pendientes.push({
      id: "medida-ruta",
      mensaje: "El trabajo admite hasta 60 pasos. Quitá los que sobren.",
    });
  if (problemaRuta)
    pendientes.push({
      id:
        sinEstacion >= 0 ? `estacion-${filas[sinEstacion].id}` : "medida-ruta",
      mensaje: problemaRuta,
      paso: filas[sinEstacion]?.id,
    });
  for (const f of activas) {
    const o = f.o;
    if (!o.nombre.trim())
      pendientes.push({
        id: `operacion-${o.clave}`,
        mensaje: "Ingresá el nombre del paso.",
        paso: o.clave,
      });
    if (o.horas != null && (o.horas < 0 || o.horas > 100000))
      pendientes.push({
        id: `horas-${o.clave}`,
        mensaje: `Revisá las horas de «${o.nombre}».`,
        paso: o.clave,
      });
    if (
      (o.horas ?? 0) > 0 &&
      opciones?.centros.find((c) => c.id === o.centroCostoId)?.tarifaHora ==
        null
    )
      pendientes.push({
        id: `centro-${o.clave}`,
        mensaje: o.centroCostoId
          ? `El centro de «${o.nombre}» necesita una tarifa publicada para ${opciones?.periodo}.`
          : `Elegí el centro de costo para las horas de «${o.nombre}».`,
        paso: o.clave,
      });
  }
  if (!Number.isFinite(input.precio) || input.precio < 0 || input.precio > 1e10)
    pendientes.push({
      id: "medida-precio",
      mensaje: "Ingresá el precio acordado, entre 0 y 10.000.000.000.",
    });
  return { pendientes, problemaRuta };
}
