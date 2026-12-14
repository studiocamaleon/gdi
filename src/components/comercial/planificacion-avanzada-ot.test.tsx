// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { simularEscenarios, type EntradaEscenarios, type ProductoEscenario } from "@/lib/escenarios-ot";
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

it("descarta respuestas tardías al actualizarse el reloj del taller o cerrar el panel", async () => {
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
  let tardia: () => void;
  vi.stubGlobal(
    "Worker",
    class {
      onmessage?: (mensaje: { data: unknown }) => void;
      postMessage() {
        tardia = () => this.onmessage?.({ data: { error: "Respuesta obsoleta" } });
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
  await act(async () => tardia());
  expect(nodo.textContent).not.toContain("Respuesta obsoleta");
  await click("Comparar escenarios");
  await click("Planificación avanzada");
  await click("Planificación avanzada");
  expect(nodo.textContent).not.toContain("Simulando");
  await act(async () => root.unmount());
});
