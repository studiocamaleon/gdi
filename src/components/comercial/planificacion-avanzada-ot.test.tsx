// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { simularEscenarios, type EntradaEscenarios, type ProductoEscenario } from "@/lib/escenarios-ot";
import { itemsDePrevision } from "@/lib/flujo-produccion";
import { recetasDeOrden } from "@/lib/produccion-prevista";
import { productoDePrueba, tallerDePrueba } from "./__fixtures__/produccion-prevista";
import { PlanificacionAvanzadaOT } from "./planificacion-avanzada-ot";
import { useEntregasPrevias } from "./use-entregas-previas";
import type { VistaPlanEntrega } from "@/lib/planificacion-entregas";

const mocks = vi.hoisted(() => ({ api: vi.fn(), cotizar: vi.fn() }));
vi.mock("@/lib/api", async (original) => ({
  ...(await original<typeof import("@/lib/api")>()),
  apiRequest: mocks.api,
}));
vi.mock("./tipo-cambio-documento", () => ({
  useMotorConTipoCambio: () => ({ cotizarYGuardar: mocks.cotizar }),
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function montar() {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("PointerEvent", MouseEvent);
  const nodo = document.createElement("div");
  const root = createRoot(nodo);
  const click = async (texto: string) => {
    const btn = [...nodo.querySelectorAll("button")].find((b) => b.textContent?.trim() === texto);
    if (!btn) throw new Error(texto);
    await act(async () => btn.click());
  };
  return { nodo, root, click };
}

it("lee la distribución vigente de un borrador, proyecta las dos entregas y rechaza un plan desactualizado sin recotizar", async () => {
  const { root, nodo, click } = montar();
  const item = productoDePrueba();
  item.cantidad = 2;
  const receta = recetasDeOrden([item])[0].receta;
  const entregas = ["a", "b"].map((clave) => ({
    clave,
    cantidad: 1,
    fechaSolicitada: "2026-12-14",
    fechaSugerida: "2026-12-14",
  }));
  item.distribucionEntregas = { estado: "LISTA", elegida: true, entregas };
  const plan = {
    ...item.distribucionEntregas,
    cantidad: 2,
    alternativaElegidaId: "elegida",
    alternativas: [{ id: "elegida", entregas: entregas.map((e) => ({ ...e, id: e.clave })) }],
    secuenciaElegida: {
      esperarCola: false,
      terminales: entregas.map((e) => ({ clave: e.clave, pasos: [e.clave] })),
      pasos: entregas.map(({ clave }) => ({
        nombre: "Corte",
        clave,
        materialSinImpresion: false,
        predecesoras: [],
        familiaCodigo: "corte",
        centroCostoId: null,
        duracionMin: 300,
      })),
    },
  } as unknown as VistaPlanEntrega["plan"];
  mocks.api
    .mockResolvedValueOnce({ plan })
    .mockResolvedValueOnce({ plan: { ...plan, desactualizado: true } });
  const taller = tallerDePrueba();
  const onProducto = vi.fn();
  const productos = [
    {
      receta,
      productoId: item.motorCodigo,
      cantidad: 2,
      nombre: item.productoNombre,
      distribucion: item.distribucionEntregas,
    },
  ];
  function Prueba() {
    const previas = useEntregasPrevias(() => {
      throw new Error("Sólo lectura");
    });
    return (
      <PlanificacionAvanzadaOT
        productos={productos}
        verDetalle={false}
        taller={taller}
        calculando={false}
        leerPlan={() => previas.leerParaSimular(item)}
        onProducto={onProducto}
      />
    );
  }
  vi.stubGlobal(
    "Worker",
    class {
      onmessage?: (mensaje: { data: unknown }) => void;
      postMessage(entrada: EntradaEscenarios) {
        this.onmessage?.({ data: { resultado: simularEscenarios(entrada) } });
      }
      terminate() {}
    },
  );
  await act(async () => root.render(<Prueba />));
  await click("Planificación avanzada");
  expect(mocks.api).not.toHaveBeenCalled();
  await click("Comparar escenarios");
  expect(mocks.api).toHaveBeenCalledExactlyOnceWith(
    "/ordenes-trabajo/items/" + item.id + "/planificacion-entregas",
  );
  expect(nodo.textContent).toContain("Lote A");
  expect(nodo.textContent).toContain("Lote B");
  expect(nodo.textContent).toContain("Fuera de fecha");
  await click("Comparar escenarios");
  expect(nodo.querySelector('[role="alert"]')?.textContent).toContain("Recalculá la distribución");
  expect(nodo.textContent).not.toContain("Lote A");
  await click("Revisar producto");
  expect(onProducto).toHaveBeenCalledWith(item.id);
  expect(mocks.cotizar).not.toHaveBeenCalled();
  await act(async () => root.unmount());
});

it("reintenta una vez si se renueva el taller durante el cálculo y descarta resultados obsoletos", async () => {
  const { root, nodo, click } = montar(),
    taller = tallerDePrueba();
  const productos: ProductoEscenario[] = [
    {
      receta: recetasDeOrden([productoDePrueba()])[0].receta,
      productoId: "cartel",
      nombre: "Cartel",
      cantidad: 1,
    },
  ];
  const terminar = vi.fn();
  const respuestas: (() => void)[] = [];
  vi.stubGlobal(
    "Worker",
    class {
      onmessage?: (mensaje: { data: unknown }) => void;
      postMessage() {
        respuestas.push(() => this.onmessage?.({ data: { error: "Respuesta obsoleta" } }));
      }
      terminate = terminar;
    },
  );
  const ver = () =>
    act(async () =>
      root.render(
        <PlanificacionAvanzadaOT
          productos={productos}
          taller={taller}
          verDetalle={false}
          calculando={false}
          leerPlan={vi.fn()}
          onProducto={vi.fn()}
        />,
      ),
    );
  await ver();
  await click("Planificación avanzada");
  await click("Comparar escenarios");
  taller.ahora = new Date(+taller.ahora + 60000);
  await ver();
  expect(terminar).toHaveBeenCalledOnce();
  expect(respuestas).toHaveLength(2);
  await act(async () => respuestas[0]());
  expect(nodo.textContent).not.toContain("Respuesta obsoleta");
  expect(nodo.textContent).toContain("Simulando");
  taller.ahora = new Date(+taller.ahora + 60000);
  await ver();
  expect(respuestas).toHaveLength(2);
  expect(nodo.textContent).toContain("Actualizá la comparación");
  await click("Comparar escenarios");
  productos[0].cantidad = 2;
  await ver();
  productos[0].cantidad = 1;
  await ver();
  expect(nodo.textContent).not.toContain("Simulando");
  expect(respuestas).toHaveLength(3);
  await click("Comparar escenarios");
  await click("Planificación avanzada");
  await click("Planificación avanzada");
  expect(nodo.textContent).not.toContain("Simulando");
  await act(async () => root.unmount());
});

it("distingue sugerencias, cambia el objetivo sin volver a simular y conserva la lectura anterior al refrescar", async () => {
  const { root, nodo, click } = montar();
  const taller = tallerDePrueba();
  const trabajo = (id: string, min: number, familiaCodigo = "corte") => ({
    id,
    pasos: [
      {
        familiaCodigo,
        clave: "corte",
        nombre: "Proceso",
        centroCostoId: null,
        duracionMin: min,
        demandaHumana: { version: 1, verificada: true, fases: [{ minutos: min, personas: 0 }] },
      },
    ],
  });
  const productos = [
    {
      receta: trabajo("nuevo", 120),
      cantidad: 1,
      nombre: "Cartel",
      productoId: "p",
      fecha: "2026-12-15",
      sugerida: true,
    },
  ];
  taller.enCola = itemsDePrevision([
    trabajo("uno", 240),
    trabajo("dos", 240),
    trabajo("otro", 30, "desconocida"),
  ]).map((i, k) => ({
    ...i,
    ordenId: "pedido",
    ordenNumero: "OT-42",
    fechaEntrega: "2026-12-17",
    loteEntregaId: i.id,
    loteEntrega: {
      id: i.id,
      nombre: "Lote " + (k + 1),
      cantidad: 1,
      unidad: "u",
      esProductoDelLote: true,
      productoNombre: "Pieza",
    },
  }));
  const simular = vi.fn(simularEscenarios);
  vi.stubGlobal(
    "Worker",
    class {
      onmessage?: (mensaje: { data: unknown }) => void;
      postMessage(entrada: EntradaEscenarios) {
        this.onmessage?.({ data: { resultado: simular(entrada) } });
      }
      terminate() {}
    },
  );
  const ver = (verDetalle = true) =>
    act(async () =>
      root.render(
        <PlanificacionAvanzadaOT
          taller={taller}
          productos={productos}
          verDetalle={verDetalle}
          calculando={false}
          onProducto={vi.fn()}
          leerPlan={vi.fn()}
        />,
      ),
    );
  await ver();
  await click("Planificación avanzada");
  await click("Comparar escenarios");
  expect(nodo.textContent).toContain("Por confirmar");
  expect(nodo.textContent).toContain("No hay días no laborables adicionales");
  expect(nodo.textContent).toContain("Referencia sugerida");
  expect(nodo.textContent).toContain("Recomendación provisional · Prioridad normal");
  expect(nodo.querySelector('a[href="/produccion/planificacion?paso=otro%3Acorte"]')).toBeTruthy();
  const campo = nodo.querySelectorAll<HTMLInputElement>('input[type="date"]')[1];
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(
      campo,
      "2026-12-14",
    );
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect(nodo.textContent).toContain("Recomendación provisional · Con prioridad");
  expect(nodo.textContent).toContain("Cumple el objetivo");
  expect(nodo.textContent).not.toContain("Fuera de fecha");
  expect(nodo.textContent).not.toContain("Calculado el hoy");
  expect(simular).toHaveBeenCalledOnce();
  expect(nodo.querySelectorAll("table[aria-label='Entregas demoradas de OT-42']")).toHaveLength(1);
  expect(nodo.textContent).toContain("Lote 1");
  expect(nodo.textContent).toContain("Lote 2");
  taller.ahora = new Date(+taller.ahora + 60000);
  productos[0].fecha = "2026-12-16";
  taller.noLaborables.add("2026-12-15");
  await ver();
  expect(nodo.textContent).toContain("Comparación desactualizada");
  expect(nodo.querySelector('[aria-pressed="true"]')?.textContent).toContain("Con prioridad");
  expect(nodo.textContent).toContain("Impacto sobre otras órdenes");
  expect(nodo.textContent).not.toContain("Recomendación provisional");
  expect(nodo.textContent).toContain("Referencia sugerida · 15/12/2026");
  expect(nodo.textContent).toContain("No hay días no laborables adicionales");
  await ver(false);
  expect(nodo.textContent).not.toContain("OT-42");
  await click("Comparar escenarios");
  expect(nodo.textContent).toContain("Sin estación");
  expect(nodo.textContent).toContain("Días no laborables adicionales registrados · 15/12/2026");
  expect(nodo.textContent).not.toContain("OT-42");
  expect(nodo.querySelector("a")).toBeNull();
  productos[0].sugerida = false;
  await ver(false);
  expect(nodo.textContent).not.toContain("Impacto sobre otras órdenes");
  await act(async () => root.unmount());
});
