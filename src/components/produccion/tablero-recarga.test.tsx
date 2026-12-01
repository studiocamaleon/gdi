// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { CapacidadesProvider } from "../navigation/capacidades-provider";
import type { TableroItemData } from "@/lib/tablero-produccion";
import { TableroProduccion } from "./tablero-produccion";
import type { DatosProduccionOperativa } from "./use-produccion-operativa";

const params = new URLSearchParams("vista=lista");
vi.mock("./simulacion-view", () => ({ SimulacionView: () => null }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }), useSearchParams: () => params }));
vi.mock("./use-produccion-operativa", () => ({
  useProduccionOperativa: (p: DatosProduccionOperativa) => ({
    items: p.initialItems, meta: p.initialMeta, actualizadoEl: new Date(p.initialActualizadoEl!),
    conexion: "respaldo", refrescar: vi.fn(), busy: false, canManage: true,
  }),
}));
vi.mock("./use-reloj-produccion", () => ({ useRelojProduccion: (_ms: number, inicial: number) => inicial }));

const meta = { alcance: "completo", vendedorSinVinculo: false, puedeGestionar: true, estacionIdsEjecutables: null } as const;
const inicial = "2026-10-15T12:00:00.000Z";
const fin = "2026-10-16T12:00:00.000Z";
const item: TableroItemData = {
  id: "item-qa", ordenId: "ot-qa", ordenNumero: "OT-QA", nombre: "Trabajo QA", codigo: "QA", specs: [],
  cantidad: 1, cantidadUnidad: "u", clienteNombre: "Cliente QA", vendedorNombre: "Vendedor QA", itemIndice: 0,
  ordenEstado: "pendiente", archivosCount: 0, fechaEntrega: null, sinRuta: false,
  pasos: Array.from({ length: 201 }, (_, indice): TableroItemData["pasos"][number] => ({
    id: "paso-" + indice, indice, nombre: "Paso " + indice, familiaCodigo: "manual", estado: "pendiente",
    rutaPasoId: null, categoriaFamilia: "manual", centroCostoId: null, centroCostoNombre: null,
    motivoBloqueo: null, iniciadoEl: null, completadoEl: null, modoRegistro: "cronometro",
    tiempoRealMin: null, tiempoFuente: null, iniciadoPorNombre: null, completadoPorNombre: null,
    tramoAbierto: null, motivoPausa: null, tiempoAcumuladoMin: 0, mesaEsMia: false, mesaUsuarioNombre: null,
    proveedorNombre: null, plazoProveedorDias: null, estadoCompra: null,
    tipoEjecucion: "tercerizado", planificadoHasta: fin, duracionEstimadaMin: 10,
  })),
};
const items = [item];
const configuracion = { estaciones: [], diasNoLaborables: [], duracionesFamilias: [] };
function tablero(fecha = inicial, trabajos = items, eta = true) {
  return <CapacidadesProvider capacidades={{ funciones: { eta_capacidad: eta } }}>
    <TableroProduccion {...configuracion} initialActualizadoEl={fecha} initialItems={trabajos} initialMeta={meta} />
  </CapacidadesProvider>;
}

afterEach(() => { vi.unstubAllGlobals(); params.set("vista", "lista"); localStorage.clear(); });

it("espera la primera proyección y conserva fechas y estados durante la actualización", async () => {
  const workers: Simulador[] = [];
  class Simulador {
    onmessage?: (event: { data: unknown }) => void;
    postMessage() { workers.push(this); }
    terminate() {}
    completar(fecha: string) {
      this.onmessage?.({ data: { resultado: { porItem: new Map(), llegadasPorEstacion: new Map(),
        traza: [{ pasoId: "paso-0", fin: new Date(fecha) }] } } });
    }
  }
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("Worker", Simulador);
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    expect(renderToStaticMarkup(tablero())).not.toContain("Listos para iniciar");
    await act(async () => root.render(tablero()));
    expect(host.textContent).toContain("Calculando");
    expect(host.querySelector("[data-group]")).toBeNull();
    await act(async () => workers[0].completar(fin));
    const fechaReal = () => host.querySelector('[data-field="real"] time')?.getAttribute("datetime");
    expect(fechaReal()).toBe(fin);
    const grupo = host.querySelector("[data-group]");
    await act(async () => root.render(tablero("2026-10-15T12:00:15Z")));
    expect(workers).toHaveLength(1);
    await act(async () => root.render(tablero("2026-10-15T12:01:00Z")));
    expect(workers).toHaveLength(2);
    expect(host.querySelector("[data-group]")).toBe(grupo);
    expect(fechaReal()).toBe(fin);
    const bloqueado = { ...item, pasos: item.pasos.map((paso, i) => i ? paso : { ...paso, estado: "bloqueado" as const }) };
    await act(async () => root.render(tablero("2026-10-15T12:01:00Z", [bloqueado])));
    await vi.waitFor(() => expect(host.querySelector('[data-group="blocked"]')).toBeTruthy());
    expect(host.querySelector('[data-group="not-started"]')).toBeNull();
    await act(async () => workers[1].completar("2027-01-01T00:00:00Z"));
    expect(fechaReal()).toBe(fin);
    await act(async () => workers[2].completar(fin));
    expect(fechaReal()).toBe(fin);
    const nuevo = { ...item, id: "nuevo", pasos: item.pasos.map(paso => ({ ...paso, id: "nuevo-" + paso.id })) };
    await act(async () => root.render(tablero(inicial, [bloqueado, nuevo])));
    await vi.waitFor(() => expect(host.querySelector('[data-group="not-started"] [data-field="real"]')?.textContent).toBe("Calculando…"));
    expect(host.querySelector('[data-group="blocked"] [data-field="real"] time')?.getAttribute("datetime")).toBe(fin);
    await act(async () => root.render(tablero(inicial, [nuevo])));
    expect(host.querySelector("[data-group]")).toBeNull();
  } finally { await act(async () => root.unmount()); }
});

it("respeta la vista de la URL desde el primer render y espera una preferencia local desconocida", () => {
  params.set("vista", "kanban");
  expect(renderToStaticMarkup(tablero())).toContain('aria-label="Kanban de producción"');
  params.delete("vista");
  expect(renderToStaticMarkup(tablero())).not.toContain("Listos para iniciar");
  params.set("vista", "lista");
  expect(renderToStaticMarkup(tablero(inicial, items, false))).toContain("Listos para iniciar");
});

it("permite reintentar un cálculo fallido sin mostrar estados provisorios", async () => {
  const intentos: Simulador[] = [];
  class Simulador {
    onerror?: () => void;
    postMessage() { intentos.push(this); }
    terminate() {}
  }
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("Worker", Simulador);
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () => root.render(tablero()));
    await act(async () => intentos[0].onerror?.());
    expect(host.textContent).toContain("No se pudo calcular");
    expect(host.querySelector("[data-group]")).toBeNull();
    const reintentar = [...host.querySelectorAll("button")].find(b => b.textContent === "Reintentar cálculo");
    expect(reintentar).toBeDefined();
    await act(async () => reintentar!.click());
    expect(intentos).toHaveLength(2);
    expect(host.textContent).toContain("Calculando");
  } finally { await act(async () => root.unmount()); }
});


it("mantiene el trabajo visible al pasar de cálculo directo a cálculo en segundo plano", async () => {
  const calcular = vi.fn();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("Worker", class { postMessage = calcular; terminate() {} });
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener() {}, removeEventListener() {} }));
  const host = document.createElement("div");
  const root = createRoot(host);
  const trabajo = { ...item, pasos: item.pasos.slice(0, 1) };
  try {
    await act(async () => root.render(tablero(inicial, [trabajo])));
    expect(calcular).not.toHaveBeenCalled();
    const grupo = host.querySelector("[data-group]");
    expect(grupo).toBeTruthy();
    await act(async () => root.render(tablero()));
    expect(calcular).toHaveBeenCalledOnce();
    expect(host.querySelector("[data-group]")).toBe(grupo);
  } finally { await act(async () => root.unmount()); }
});
