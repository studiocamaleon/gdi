import { agruparImpacto, recomendarEscenario, tiempoTranscurrido } from "./recomendacion-escenarios";
import { it, expect, vi, afterEach } from "vitest";
import {
  tallerDePrueba,
  productoDePrueba,
} from "@/components/comercial/__fixtures__/produccion-prevista";
import { itemsDePrevision, estimarDemoraNuevos } from "./flujo-produccion";
import { recetasDeOrden } from "./produccion-prevista";
import { simularEscenarios, type EntradaEscenarios, type ProductoEscenario } from "./escenarios-ot";

function trabajo(id: string, min: number, estacion = "corte") {
  return {
    id,
    pasos: [
      {
        familiaCodigo: estacion,
        nombre: "Cortar",
        clave: "inicio",
        demandaHumana: { version: 1, verificada: true, fases: [{ minutos: min, personas: 0 }] },
        centroCostoId: null,
        duracionMin: min,
      },
    ],
  };
}
function caso(): EntradaEscenarios {
  const taller = tallerDePrueba();
  const [existente] = itemsDePrevision([trabajo("anterior", 480)]);
  taller.enCola.push({
    ...existente,
    ordenNumero: "OT-20",
    ordenId: "orden-ajena",
    clienteNombre: "Cliente reservado",
    fechaEntrega: "2026-12-14",
  });
  return {
    taller,
    productos: [
      {
        receta: trabajo("nuevo", 120),
        nombre: "Cartel",
        cantidad: 10,
        productoId: "cartel",
        fecha: "2026-12-14",
      },
    ],
    verDetalle: true,
  };
}

it("conserva la ETA normal, detecta el cuello e identifica un nuevo atraso al priorizar sin tocar la cola", () => {
  const entrada = caso(),
    original = structuredClone(entrada);
  const [normal, prioridad, cola] = simularEscenarios(entrada);
  const eta = estimarDemoraNuevos({
    ...entrada.taller,
    nuevos: entrada.productos.map((p) => p.receta),
  });
  expect(normal.fin).toEqual(eta.get("nuevo")!.finEstimado);
  expect(normal).toMatchObject({
    fecha: "2026-12-15",
    vencidas: 1,
    cuello: { paso: "Cortar", estacion: "Corte", esperaMin: 480 },
    impacto: { ordenes: 0 },
  });
  expect(prioridad).toMatchObject({
    fecha: "2026-12-14",
    vencidas: 0,
    cuello: null,
    impacto: { atrasos: 1, ordenes: 1, detalle: [{ numero: "OT-20", cambio: "atraso" }] },
  });
  expect(cola.fin).toEqual(normal.fin);
  expect(cola.impacto.desplazados).toBe(0);
  expect(entrada).toEqual(original);
});
it("atribuye la espera sólo a la rama que demora el armado, no a un paso paralelo más corto", () => {
  const e = caso();
  e.taller.enCola = itemsDePrevision([trabajo("anterior", 24)]);
  e.productos[0].receta = recetasDeOrden([productoDePrueba()])[0].receta;
  const [normal] = simularEscenarios(e);
  expect(normal.cuello).toBeNull();
  expect(normal.fin?.toISOString()).toBe("2026-12-14T13:20:00.000Z");
});
it.each(["en_curso", "reservada"])("respeta la ocupación %s al subir prioridad", (estado) => {
  const e = caso();
  const paso = e.taller.enCola[0].pasos[0];
  if (estado === "en_curso") Object.assign(paso, { estado, iniciadoEl: e.taller.ahora.toISOString() });
  else
    Object.assign(paso, {
      planificadoDesde: e.taller.ahora.toISOString(),
      planificadoHasta: "2026-12-14T20:00:00.000Z",
    });
  const [normal, urgente] = simularEscenarios(e);
  expect(urgente.fin).toEqual(normal.fin);
  expect(urgente.fecha).toBe("2026-12-15");
  expect(urgente.impacto.ordenes).toBe(0);
});
it("respeta márgenes por producto, distingue atrasos anteriores y agrupa componentes", () => {
  const e = caso(),
    ot = e.taller.enCola[0];
  e.taller.margenEtaDias = 1;
  e.taller.productosSinMargenEntrega = ["cartel"];
  ot.fechaEntrega = "2026-12-15";
  const [hijo] = itemsDePrevision([trabajo("componente", 30, "armado")]);
  e.taller.enCola.push({
    ...hijo,
    parentItemId: ot.id,
    ordenId: ot.ordenId,
    ordenNumero: ot.ordenNumero,
  });
  expect(simularEscenarios(e)[1]).toMatchObject({
    fecha: "2026-12-14",
    impacto: { ordenes: 1, atrasos: 0, pierdenMargen: 1, detalle: [{ cambio: "pierde-margen" }] },
  });
  ot.fechaEntrega = "2026-12-11";
  expect(simularEscenarios(e)[1].impacto).toMatchObject({
    atrasos: 0,
    detalle: [{ cambio: "ya-tarde" }],
  });
});
it("permite priorizar un producto dejando el otro detrás de las OT existentes", () => {
  const e = caso();
  e.productos.push({ ...e.productos[0], receta: trabajo("segundo", 60) });
  e.priorizar = "segundo";
  const [, urgente] = simularEscenarios(e);
  expect(urgente.filas.map((f) => f.fechaProduccion)).toEqual(["2026-12-15", "2026-12-14"]);
  expect(urgente.impacto.atrasos).toBe(0);
});
it("compara el turno conservador con un hueco que desplazaría una tarea futura", () => {
  const e = caso();
  e.taller.enCola[0].pasos[0].planificadoDesde = "2026-12-14T13:00:00Z";
  const [normal, , cola] = simularEscenarios(e);
  expect(normal.impacto.ordenes).toBe(1);
  expect(cola.impacto.ordenes).toBe(0);
  expect(cola.fin! > normal.fin!).toBe(true);
});
it("mantiene el piso de materiales, feriados, margen y zona aunque se elija una fecha anterior", () => {
  const e = caso();
  e.desde = "2026-12-15";
  e.taller.margenEtaDias = 1;
  e.taller.noLaborables.add("2026-12-16");
  e.productos[0].receta.pasos[0].planificadoDesde = "2026-12-16T03:00:00Z";
  for (const escenario of simularEscenarios(e)) {
    expect(escenario.filas[0].fechaProduccion).toBe("2026-12-17");
    expect(escenario.fecha).toBe("2026-12-18");
    expect(escenario.cuello).toBeNull();
  }
  expect(() => simularEscenarios({ ...e, desde: "2026-12-13" })).toThrow(/desde hoy/);
});
function fraccionado(): EntradaEscenarios {
  const e = caso();
  e.taller.enCola = [];
  const p = e.productos[0];
  p.distribucion = {
    estado: "LISTA",
    elegida: true,
    entregas: ["a", "b"].map((clave) => ({
      clave,
      cantidad: 5,
      fechaSolicitada: "2026-12-14",
      fechaSugerida: null,
    })),
  };
  const operacion = (clave: string, duracionMin: number, predecesoras: string[]) => ({
    ...trabajo("a", duracionMin).pasos[0],
    clave,
    predecesoras,
    materialSinImpresion: false,
  });
  p.secuencia = {
    esperarCola: false,
    pasos: [
      operacion("unica", 30, []),
      operacion("primera", 20, ["unica"]),
      operacion("segunda", 510, ["primera"]),
    ],
    terminales: [
      { clave: "a", pasos: ["primera"] },
      { clave: "b", pasos: ["segunda"] },
    ],
  };
  return e;
}
it("usa tandas y terminales reales, conserva una preparación común y fechas por entrega", () => {
  const e = fraccionado();
  const [normal] = simularEscenarios(e);
  expect(normal.filas).toMatchObject([
    { lote: "Lote A", cantidad: 5, fechaProduccion: "2026-12-14", nivel: "ok" },
    { lote: "Lote B", cantidad: 5, fechaProduccion: "2026-12-15", nivel: "tarde" },
  ]);
  expect(normal.fin?.toISOString()).toBe("2026-12-15T12:20:00.000Z");
  expect(normal.vencidas).toBe(1);
  expect(normal.fecha).toBe("2026-12-15");
});
it("no inventa fechas al faltar el plan, las cantidades o la provisión de material", () => {
  const e = fraccionado();
  const p: ProductoEscenario = e.productos[0];
  p.secuencia!.terminales[0].pasos = ["inexistente"];
  expect(() => simularEscenarios(e)).toThrow(/Faltan operaciones/);
  p.cantidad = 11;
  expect(() => simularEscenarios(e)).toThrow(/Distribuir entregas/);
  p.secuencia = null;
  p.receta = { id: "nuevo", pasos: [], motivoSinEstimar: "Falta fecha de reposición" };
  expect(() => simularEscenarios(e)).toThrow(/reposición/);
});
it("advierte ante una cola incompleta y no devuelve fechas si falta la duración", () => {
  const e = caso();
  e.taller.enCola[0].pasos[0].duracionEstimadaMin = null;
  e.productos[0].receta.pasos[0].duracionMin = null;
  expect(simularEscenarios(e)[0]).toMatchObject({
    fecha: null,
    condicional: true,
    impacto: { sinComparar: 1 },
  });
});
afterEach(() => vi.unstubAllGlobals());
it("el worker sólo devuelve totales sin permiso, sin ID, nombres ni trazas de otras órdenes", async () => {
  const e = caso();
  e.verDetalle = false;
  const scope = {
    postMessage: vi.fn(),
    onmessage: vi.fn<(event: MessageEvent<EntradaEscenarios>) => void>(),
  };
  vi.stubGlobal("self", scope);
  await import("../hooks/escenarios-ot.worker");
  scope.onmessage({ data: structuredClone(e) } as MessageEvent<EntradaEscenarios>);
  const datos = scope.postMessage.mock.calls[0][0];
  expect(datos.resultado[1].impacto).toMatchObject({ ordenes: 1, detalle: [], atrasos: 1 });
  expect(JSON.stringify(datos)).not.toMatch(
    /OT-20|Cliente reservado|orden-ajena|reservasHumanas|traza/,
  );
});

it("compara cada producto y el pedido completo en el mismo instante sin cambiar los otros escenarios", () => {
  const e = caso();
  e.productos.push({ ...e.productos[0], receta: trabajo("segundo", 60, "armado") });
  const r = simularEscenarios({ ...e, compararProductos: true });
  expect(r).toHaveLength(5);
  expect(r.slice(3).map((p) => p.preferido)).toEqual(["nuevo", "segundo"]);
  expect(r.slice(0, 3)).toEqual(simularEscenarios(e));
  expect(r[3]).toEqual(simularEscenarios({ ...e, priorizar: "nuevo" })[1]);
  expect(r[4]).toEqual(simularEscenarios({ ...e, priorizar: "segundo" })[1]);
  expect(recomendarEscenario(r, "2026-12-14")).toMatchObject({
    indice: 0,
    cumple: false,
    algunaCumple: true,
  });
});
it("prefiere una prioridad individual si permite cumplir el objetivo con menor impacto", () => {
  const e = caso();
  e.productos[0].sugerida = true;
  e.productos[0].fecha = "2026-12-15";
  e.taller.enCola[0].fechaEntrega = "2026-12-17";
  const [normal, urgente, cola] = simularEscenarios(e);
  const individual = { ...urgente, preferido: "nuevo" };
  const todos = { ...urgente, impacto: { ...urgente.impacto, ordenes: 3 } };
  const r = [normal, todos, cola, individual];
  expect(recomendarEscenario(r)?.indice).toBe(0);
  expect(recomendarEscenario(r, "2026-12-14")).toMatchObject({ indice: 3, cumple: true });
  expect(recomendarEscenario(r, "2026-12-13")).toMatchObject({ cumple: false, algunaCumple: false });
  expect(recomendarEscenario([normal, { ...normal, tipo: "urgente" }])?.indice).toBe(0);
  expect(recomendarEscenario([{ ...normal, fin: null }])).toBeNull();
  expect(
    recomendarEscenario([{ ...normal, impacto: { ...normal.impacto, sinComparar: 1 } }]),
  ).toBeNull();
});
it("puede ceder el turno si el cliente acepta una fecha posterior a la sugerida", () => {
  const e = caso();
  e.productos[0].sugerida = true;
  e.productos[0].fecha = "2026-12-14";
  const [normal, , cola] = simularEscenarios(e);
  expect(normal.filas[0].nivel).toBe("tarde");
  expect(normal.vencidas).toBe(0);
  const posterior = { ...cola, fecha: "2026-12-16" };
  const ocupa = { ...normal, impacto: { ...normal.impacto, ordenes: 1 } };
  expect(recomendarEscenario([ocupa, posterior])?.indice).toBe(0);
  expect(recomendarEscenario([ocupa, posterior], "2026-12-16")?.indice).toBe(1);
  e.productos[0].sugerida = false;
  expect(simularEscenarios(e)[0].vencidas).toBe(1);
});

it("informa el paso y su motivo sólo a Planificación, sin exponer datos de otra OT a ventas", () => {
  const e = caso();
  const otra = itemsDePrevision([trabajo("oculto", 80, "sin-configurar")])[0];
  Object.assign(otra, { nombre: "Trabajo privado", ordenNumero: "OT-reservada" });
  Object.assign(otra.pasos[0], {
    nombre: "Proceso reservado",
    requiereMaquina: true,
    maquinaId: "prensa-ajena",
  });
  e.taller.enCola.push(otra);
  const normal = simularEscenarios(e)[0];
  expect(normal.avisos).toMatchObject([
    {
      numero: "OT-reservada",
      paso: "Proceso reservado",
      pasoId: "oculto:inicio",
      motivo: "Sin estación",
      accion: expect.stringContaining("máquina"),
    },
  ]);
  expect(recomendarEscenario([normal])).toMatchObject({ provisional: true });
  const anonimo = simularEscenarios({ ...e, verDetalle: false });
  expect(anonimo[0].avisos).toMatchObject([{ motivo: "Sin estación", cantidad: 1 }]);
  expect(JSON.stringify(anonimo)).not.toMatch(
    /oculto|OT-reservada|reservado|Trabajo privado|prensa-ajena/,
  );
  e.taller.enCola[1].ordenNumero = "";
  expect(JSON.stringify(simularEscenarios(e))).not.toContain("Proceso reservado");
});
it("identifica un bloqueo de la cola y evita recomendar un producto propio sin estación", () => {
  const e = caso();
  e.taller.enCola[0].pasos[0].estado = "bloqueado";
  e.productos[0].receta = trabajo("propio", 60, "sin-estacion");
  const r = simularEscenarios(e);
  expect(r[0].avisos).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ motivo: "Paso bloqueado" }),
      expect.objectContaining({ motivo: "Sin estación", productoId: "propio" }),
    ]),
  );
  expect(recomendarEscenario(r)).toBeNull();
});
it("conserva nombre y número de lote, cuenta una OT y no suma retrasos simultáneos", () => {
  const e = caso();
  e.taller.enCola = itemsDePrevision([trabajo("a", 30), trabajo("b", 40)]).map((i, k) => ({
    ...i,
    ordenNumero: "OT-8",
    ordenId: "ot-ocho",
    fechaEntrega: "2026-12-11",
    loteEntregaId: "lote" + k,
    loteEntrega: {
      id: "lote" + k,
      nombre: k ? "Lote B" : "Lote A",
      productoNombre: "Exhibidor",
      cantidad: 5,
      unidad: "u",
      esProductoDelLote: true,
    },
  }));
  const impacto = simularEscenarios(e)[1].impacto;
  expect(impacto).toMatchObject({ ordenes: 1, yaTarde: 2, atrasos: 0 });
  expect(agruparImpacto(impacto.detalle)).toMatchObject([
    {
      numero: "OT-8",
      mayorDemora: 120,
      productos: [
        { producto: "Exhibidor", lote: "Lote A" },
        { producto: "Exhibidor", lote: "Lote B" },
      ],
    },
  ]);
});
it("muestra tiempos transcurridos largos en días completos, horas y minutos", () => {
  expect(tiempoTranscurrido(1440)).toBe("1 día");
  expect(tiempoTranscurrido(312 * 60 + 56)).toBe("13 días 56 min");
  expect(tiempoTranscurrido(101 * 60 + 14)).toBe("4 días 5 h 14 min");
  expect(tiempoTranscurrido(59)).toBe("59 min");
});
