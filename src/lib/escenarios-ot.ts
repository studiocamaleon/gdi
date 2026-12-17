import { gruposCompromiso } from "../../apps/api/src/planificacion-entregas/grupos-compromiso";
import { diagnosticarCapacidad } from "./diagnostico-escenarios";
import { describirEta } from "./eta-fechas";
import {
  itemsDePrevision,
  simularFlujo,
  type ItemHipotetico,
  type PasoProgramado,
  type ResultadoSimulacion,
  type SimulacionItem,
} from "./flujo-produccion";
import { margenEntregaProducto } from "./margen-entrega-producto";
import {
  nombreLoteEntrega,
  validarDistribucion,
  type ResumenDistribucion,
  type VistaPlanEntrega,
} from "./planificacion-entregas";
import type { TallerPrevisto } from "./produccion-prevista";
import { resolverEstacionDePaso, SIN_ESTACION_KEY, type TableroItemData } from "./tablero-produccion";
import { claveFechaEnZona, esFechaCalendario, instanteDe } from "./zona";

export type ProductoEscenario = {
  receta: ItemHipotetico;
  nombre: string;
  productoId: string;
  fecha?: string;
  // Una ETA automática nunca se presenta como fecha acordada.
  sugerida?: boolean;
  cantidad: number;
  distribucion?: ResumenDistribucion | null;
  secuencia?: NonNullable<VistaPlanEntrega["plan"]>["secuenciaElegida"];
};
export type EntradaEscenarios = {
  taller: TallerPrevisto;
  productos: ProductoEscenario[];
  priorizar?: string;
  compararProductos?: boolean;
  desde?: string;
  verDetalle: boolean;
};

type Cambio = "atraso" | "ya-tarde" | "pierde-margen" | "mas-tarde" | "sin-fecha";
export type Impacto = {
  numero: string;
  producto: string;
  lote?: string;
  pasoId?: string;
  demoraMin: number;
  cambio: Cambio;
  entrega: string | null;
  antes: Date;
  despues: Date;
};

function plazo(
  taller: TallerPrevisto,
  eta: SimulacionItem,
  productoId?: string | null,
  fecha?: string | null,
) {
  return describirEta(eta, fecha ?? null, {
    ...taller,
    margenDias: margenEntregaProducto(
      taller.margenEtaDias,
      productoId,
      taller.productosSinMargenEntrega,
    ),
  })!;
}

function cierre(grupo: TableroItemData[], simulacion: ResultadoSimulacion) {
  let fin: Date | null = null;
  for (const item of grupo) {
    if (item.pasos.every((p) => p.estado === "hecho")) continue;
    const eta = simulacion.porItem.get(item.id);
    if (!eta?.finEstimado || eta.sinEstimar) return null;
    if (!fin || eta.finEstimado > fin) fin = eta.finEstimado;
  }
  return fin;
}

// Comparar siempre contra el taller sin la venta. Un componente o una tanda
// pueden moverse sin cambiar el fin del compromiso que se le hizo al cliente.
function impacto(
  taller: TallerPrevisto,
  grupos: TableroItemData[][],
  base: ResultadoSimulacion,
  sim: ResultadoSimulacion,
  verDetalle: boolean,
) {
  const ordenes = new Set<string>();
  const detalle: Impacto[] = [];
  let atrasos = 0,
    yaTarde = 0,
    pierdenMargen = 0,
    sinComparar = 0,
    desplazados = 0;
  const porPaso = new Map(sim.traza.map((p) => [p.pasoId, p]));
  const afectados = new Map<string, string>();
  for (const paso of base.traza) {
    const actual = porPaso.get(paso.pasoId);
    if (actual && (actual.inicio > paso.inicio || actual.fin > paso.fin)) {
      desplazados++;
      if (!afectados.has(paso.itemId)) afectados.set(paso.itemId, paso.pasoId);
    }
  }
  for (const grupo of grupos) {
    const antes = cierre(grupo, base),
      despues = cierre(grupo, sim);
    if (!antes || !despues) {
      sinComparar++;
      continue;
    }
    if (despues <= antes) continue;
    const raiz = grupo.find((i) => !grupo.some((p) => p.id === i.parentItemId)) ?? grupo[0];
    ordenes.add(raiz.ordenId);
    const entrega = raiz.fechaEntrega?.slice(0, 10) || null;
    const nivel = (finEstimado: Date) =>
      plazo(
        taller,
        { finEstimado, parcial: false, sinEstimar: false, asumeDesbloqueo: false },
        raiz.productoId,
        entrega,
      ).nivel;
    const previo = nivel(antes),
      nuevo = nivel(despues);
    const cambio: Cambio = !entrega
      ? "sin-fecha"
      : nuevo === "tarde"
        ? previo === "tarde"
          ? "ya-tarde"
          : "atraso"
        : nuevo === "sin-margen" && previo === "ok"
          ? "pierde-margen"
          : "mas-tarde";
    if (cambio === "atraso") atrasos++;
    if (cambio === "ya-tarde") yaTarde++;
    if (cambio === "pierde-margen") pierdenMargen++;
    if (verDetalle && raiz.ordenNumero)
      detalle.push({
        numero: raiz.ordenNumero,
        producto: raiz.loteEntrega?.productoNombre || raiz.nombre || "Producto",
        lote: raiz.loteEntrega?.nombre,
        pasoId: grupo.map((i) => afectados.get(i.id)).find(Boolean),
        cambio,
        entrega,
        antes,
        despues,
        demoraMin: Math.ceil((+despues - +antes) / 60000),
      });
  }
  const prioridad: Cambio[] = ["atraso", "pierde-margen", "ya-tarde", "sin-fecha", "mas-tarde"];
  detalle.sort(
    (a, b) => prioridad.indexOf(a.cambio) - prioridad.indexOf(b.cambio) || b.demoraMin - a.demoraMin,
  );
  return { ordenes: ordenes.size, atrasos, yaTarde, pierdenMargen, sinComparar, desplazados, detalle };
}

function preparar(p: ProductoEscenario, piso: number): ItemHipotetico {
  const { receta, distribucion, secuencia } = p;
  const error = (motivo: string): never => {
    throw new Error(p.nombre + " · " + motivo);
  };
  if (!receta.pasos.length || receta.motivoSinEstimar)
    error(receta.motivoSinEstimar || "Revisá la ruta de producción.");
  if (distribucion) {
    if (
      !distribucion.elegida ||
      validarDistribucion(p.cantidad, distribucion.entregas) ||
      !secuencia?.pasos.length
    )
      return error(
        "Revisá la alternativa en Distribuir entregas. Los planes que reprograman otras OT se evalúan allí.",
      );
    if (receta.pasos.some((op) => op.loteOrdenId || op.personalFijo))
      error("Revisá la distribución con el lote compartido o el personal asignado antes de simular.");
    const claves = new Set(secuencia.pasos.map((op) => op.clave));
    const terminales = new Map(secuencia.terminales.map((t) => [t.clave, t.pasos]));
    if (
      claves.size !== secuencia.pasos.length ||
      terminales.size !== distribucion.entregas.length ||
      distribucion.entregas.some(
        (e) => !terminales.get(e.clave)?.length || terminales.get(e.clave)!.some((k) => !claves.has(k)),
      ) ||
      secuencia.pasos.some(
        (op) => !Number.isFinite(op.duracionMin) || op.predecesoras.some((k) => !claves.has(k)),
      )
    )
      error("Faltan operaciones del plan. Volvé a calcular la distribución.");
    // El motor de materiales establece un piso para todo el producto.
    for (const paso of receta.pasos)
      if (paso.planificadoDesde) piso = Math.max(piso, Date.parse(paso.planificadoDesde));
  }
  const pasos: ItemHipotetico["pasos"] = distribucion ? secuencia!.pasos : receta.pasos;
  return {
    ...receta,
    pasos: pasos.map((paso) => {
      const desde = Math.max(piso, paso.planificadoDesde ? Date.parse(paso.planificadoDesde) : 0);
      if (!Number.isFinite(desde)) error("Revisá la fecha de disponibilidad del material.");
      return { ...paso, planificadoDesde: desde ? new Date(desde).toISOString() : null };
    }),
  };
}

// Seguir el criterio de espera de Distribuir entregas, incluso si varias
// estaciones comparten equipo o personal. Nunca mover una reserva existente.
function esperarTurno(taller: TallerPrevisto, base: ResultadoSimulacion, item: TableroItemData) {
  return {
    ...item,
    pasos: item.pasos.map((paso) => {
      if (paso.tipoEjecucion !== "interno") return paso;
      const recurso = resolverEstacionDePaso(taller.estaciones, paso);
      const estacion = recurso?.id ?? SIN_ESTACION_KEY;
      const empleados = recurso?.planificacionPorEmpleados
        ? new Set(recurso.empleados?.map((e) => e.id))
        : null;
      let piso = paso.planificadoDesde ? Date.parse(paso.planificadoDesde) : 0;
      for (const t of base.traza) {
        if (
          t.estacionKey === estacion ||
          (recurso?.equipoProduccion?.id && t.equipoProduccionId === recurso.equipoProduccion.id) ||
          (empleados && t.reservasHumanas?.some((r) => r.empleadoIds?.some((id) => empleados.has(id))))
        ) {
          piso = Math.max(piso, +t.fin);
        }
      }
      return piso ? { ...paso, planificadoDesde: new Date(piso).toISOString() } : paso;
    }),
  };
}

// Sólo atribuir una espera a la cola si el cierre también se posterga.
// Seguir hacia atrás la rama que efectivamente libera la última operación.
function cuello(
  taller: TallerPrevisto,
  nuevos: TableroItemData[],
  sim: ResultadoSimulacion,
  libre: ResultadoSimulacion,
) {
  const propios = new Map(nuevos.map((i) => [i.id, i]));
  const pasos = sim.traza.filter((p) => propios.has(p.itemId));
  const real = new Map(pasos.map((p) => [p.pasoId, p]));
  const referencia = new Map(libre.traza.map((p) => [p.pasoId, p]));
  const ultimo = (lista: PasoProgramado[]) =>
    lista.reduce<PasoProgramado | undefined>((a, b) => (!a || a.fin < b.fin ? b : a), undefined);
  let actual = ultimo(pasos);
  const sinCarga = ultimo(libre.traza);
  if (!actual || !sinCarga || actual.fin <= sinCarga.fin || pasos.length !== libre.traza.length)
    return null;
  const diferenciaMin = Math.round((+actual.fin - +sinCarga.fin) / 60000);
  let mayor = 0,
    resultado = null;
  while (actual) {
    const previo = referencia.get(actual.pasoId);
    if (!previo) return null;
    const espera = actual.esperaMin - previo.esperaMin;
    if (espera > mayor && !actual.tercerizado) {
      mayor = espera;
      const estacionKey = actual.estacionKey;
      resultado = {
        id: actual.itemId,
        paso: propios.get(actual.itemId)!.pasos[actual.pasoIndice].nombre,
        estacion: taller.estaciones.find((e) => e.id === estacionKey)?.nombre,
        esperaMin: espera,
        diferenciaMin,
      };
    }
    actual = ultimo(actual.predecesorPasoIds.flatMap((id) => real.get(id) ?? []));
  }
  return resultado;
}

function entregas(taller: TallerPrevisto, productos: ProductoEscenario[], sim: ResultadoSimulacion) {
  const traza = new Map(sim.traza.map((p) => [p.pasoId, p]));
  return productos.flatMap((p) => {
    const id = p.receta.id;
    const eta = sim.porItem.get(id) ?? {
      sinEstimar: true,
      finEstimado: null,
      parcial: false,
      asumeDesbloqueo: false,
    };
    const fila = (
      lote: string | null,
      cantidad: number,
      fecha: string | undefined | null,
      proyeccion: SimulacionItem,
      sugerida = p.sugerida === true,
    ) => ({ id, lote, cantidad, fecha, sugerida, ...plazo(taller, proyeccion, p.productoId, fecha) });
    if (!p.distribucion) return [fila(null, p.cantidad, p.fecha, eta)];
    return p.distribucion.entregas.map((e, i) => {
      const claves = p.secuencia!.terminales.find((t) => t.clave === e.clave)!.pasos;
      const pasos = claves.flatMap((k) => traza.get(id + ":" + k) ?? []);
      const fin =
        pasos.length === claves.length ? new Date(Math.max(...pasos.map((op) => +op.fin))) : null;
      return fila(
        nombreLoteEntrega(i),
        e.cantidad,
        e.fechaSolicitada || e.fechaSugerida,
        {
          ...eta,
          finEstimado: fin,
          sinEstimar: !fin,
          motivoSinEstimar: fin ? undefined : eta.motivoSinEstimar,
        },
        !e.fechaSolicitada,
      );
    });
  });
}

export function simularEscenarios({
  taller,
  productos,
  desde,
  priorizar,
  compararProductos,
  verDetalle,
}: EntradaEscenarios) {
  if (!productos.length) throw new Error("Agregá un producto que requiera producción.");
  if (desde && (!esFechaCalendario(desde) || desde < claveFechaEnZona(taller.ahora, taller.zona)))
    throw new Error("Elegí una fecha de inicio desde hoy en adelante.");
  const piso = desde ? +instanteDe(desde, "00:00", taller.zona) : 0;
  const nuevos = itemsDePrevision(productos.map((p) => preparar(p, piso)));
  const correr = (items: TableroItemData[]) => simularFlujo({ ...taller, items });
  const base = correr(taller.enCola);
  const grupos = gruposCompromiso(taller.enCola).filter((g) =>
    g.some((i) => i.pasos.some((p) => p.estado !== "hecho")),
  );
  const libre = correr(nuevos);
  const protegidos = nuevos.map((n) => esperarTurno(taller, base, n));
  const ordinarios = nuevos.map((n, i) => (productos[i].secuencia?.esperarCola ? protegidos[i] : n));
  const origenes = new Map(nuevos.flatMap((n) => n.pasos.map((p) => [p.id, n.id] as const)));
  const porId = new Map(nuevos.map((n) => [n.id, n]));
  const propios = new Set(porId.keys());
  function conPrioridad(id?: string) {
    const prioridad = id ? new Set([id]) : new Set(propios);
    // También hay que liberar el trabajo previo al lote compartido.
    for (const clave of prioridad) {
      for (const paso of porId.get(clave)?.pasos ?? []) {
        for (const dependencia of paso.predecesorPasoIds ?? []) {
          const origen = origenes.get(dependencia);
          if (origen) prioridad.add(origen);
        }
      }
    }
    return ordinarios.map((i) => (prioridad.has(i.id) ? { ...i, prioridadPlanificacion: -1 } : i));
  }
  const incierta = (s: ResultadoSimulacion) =>
    [...s.porItem.values()].some(
      (e) => e.parcial || e.asumeDesbloqueo || e.sinEstimar || !e.finEstimado,
    );
  const condicional = incierta(base);
  const esperaElegida = productos.some((p) => p.secuencia?.esperarCola);
  function evaluar(tipo: "normal" | "urgente" | "cola", items: TableroItemData[], preferido?: string) {
    const sim = correr([...taller.enCola, ...items]);
    const filas = entregas(taller, productos, sim);
    const completa =
      filas.every((f) => f.fechaSugerida) &&
      items.every((i) => {
        const eta = sim.porItem.get(i.id);
        return eta?.finEstimado && !eta.sinEstimar;
      });
    const fin = completa
      ? new Date(Math.max(...items.map((n) => +sim.porItem.get(n.id)!.finEstimado!)))
      : null;
    return {
      tipo,
      preferido,
      avisos: diagnosticarCapacidad(taller, [...taller.enCola, ...items], sim, propios, verDetalle),
      sinMargen: filas.filter((f) => !f.sugerida && f.nivel === "sin-margen").length,
      esperaElegida,
      fin,
      filas,
      condicional: condicional || incierta(sim),
      fecha: completa
        ? filas
            .map((f) => f.fechaSugerida!)
            .sort()
            .at(-1)
        : null,
      impacto: impacto(taller, grupos, base, sim, verDetalle),
      cuello:
        completa && tipo !== "cola" && !esperaElegida
          ? cuello(taller, nuevos, sim, preferido ? correr(items) : libre)
          : null,
      vencidas: filas.filter((f) => !f.sugerida && f.nivel === "tarde").length,
    };
  }
  const escenarios = [
    evaluar("normal", ordinarios),
    evaluar("urgente", conPrioridad(priorizar), priorizar || undefined),
    evaluar("cola", protegidos),
  ];
  if (compararProductos && !priorizar && ordinarios.length > 1) {
    for (const producto of ordinarios)
      escenarios.push(evaluar("urgente", conPrioridad(producto.id), producto.id));
  }
  return escenarios;
}

export type EscenarioOT = ReturnType<typeof simularEscenarios>[number];
export type RespuestaEscenarios = { resultado: EscenarioOT[] } | { error: string };
