import { renderToReadableStream } from "react-dom/server";
import { beforeEach, expect, it, vi } from "vitest";
import CrearPropuestaPage from "./page";

const { consultar, autorizar } = vi.hoisted(() => ({
  consultar: vi.fn(), autorizar: vi.fn(),
}));
vi.mock("@/lib/capacidades-server", () => ({
  tieneCapacidad: async () => true, puedeConfigurar: autorizar,
}));
vi.mock("@/lib/clientes-api", () => ({ getClientes: consultar }));
vi.mock("@/lib/auth", () => ({ tryGetCurrentUser: async () => null }));
vi.mock("@/lib/productos-servicios-api", () => ({
  getProductos: async () => [], getCargosDirectosCatalogo: async () => [],
}));
vi.mock("@/components/navigation/funcion-no-incluida", () => ({ FuncionNoIncluida: () => null }));
vi.mock("@/components/dashboard/module-page-skeleton", () => ({ ModulePageSkeleton: () => null }));
vi.mock("@/components/comercial/propuesta-ficha", () => ({
  PropuestaFicha: ({ inicio }: { inicio?: { tipo: string; clienteId: string } }) =>
    <main>{inicio ? inicio.tipo + "/" + inicio.clienteId : "sin selección"}</main>,
}));

const clienteId = "11111111-1111-4111-8111-111111111111";
async function abrir(params: Record<string, string | string[] | undefined>) {
  const stream = await renderToReadableStream(<CrearPropuestaPage searchParams={Promise.resolve(params)} />);
  await stream.allReady;
  return new Response(stream).text();
}
beforeEach(() => {
  consultar.mockReset().mockResolvedValue([{ id: clienteId, activo: true }]);
  autorizar.mockReset().mockResolvedValue(true);
});

it.each([
  ["orden_trabajo", "ordenes"],
  ["presupuesto", "presupuestos"],
])("abre %s con la ficha exacta aunque no aparezca entre los primeros clientes", async (tipo, modulo) => {
  expect(await abrir({ clienteId, tipo })).toContain(tipo + "/" + clienteId);
  expect(consultar).toHaveBeenCalledWith({ id: clienteId, limit: 1 }, true);
  expect(autorizar).toHaveBeenCalledWith(modulo, "comercial." + modulo + ".gestionar");
});

it("mantiene el ingreso normal sin parámetros", async () => {
  expect(await abrir({})).toContain("sin selección");
  expect(consultar).toHaveBeenCalledWith({ limit: 30 }, true);
});

it("rechaza enlaces incompletos, ambiguos o sin permiso antes de buscar", async () => {
  const tipo = "orden_trabajo";
  for (const params of [{ clienteId }, { clienteId, tipo: "otro" }, { tipo, clienteId: "../otra" }, { tipo, clienteId: [clienteId] }])
    expect(await abrir(params)).toContain("No se pudo abrir");
  autorizar.mockResolvedValue(false);
  expect(await abrir({ tipo, clienteId })).toContain("No se pudo abrir");
  expect(consultar).not.toHaveBeenCalled();
});

it("evita seleccionar por error una ficha inactiva, de otra empresa o no disponible", async () => {
  const params = { tipo: "presupuesto", clienteId };
  for (const clientes of [[], [{ id: "otro", activo: true }], [{ id: clienteId, activo: false }]]) {
    consultar.mockResolvedValueOnce(clientes);
    expect(await abrir(params)).toContain("No se pudo abrir");
  }
  consultar.mockRejectedValueOnce(new Error("Error de red"));
  expect(await abrir(params)).toContain("No se pudo abrir");
});
