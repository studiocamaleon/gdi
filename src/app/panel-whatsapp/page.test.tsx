import { afterEach, beforeEach, expect, it, vi } from "vitest";
import FormularioWhatsApp from "./page";

const mocks = vi.hoisted(() => ({
  sesion: vi.fn(),
  plan: vi.fn(),
  cliente: vi.fn(),
}));
vi.mock("@/lib/auth-server", () => ({ getCurrentUserCached: mocks.sesion }));
vi.mock("@/lib/clientes-api", () => ({ getClienteById: mocks.cliente }));
vi.mock("@/lib/capacidades-server", () => ({
  consultarCapacidadesCached: mocks.plan,
}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("404");
  },
}));
vi.mock("@/components/comercial/crear-propuesta-content", () => ({
  CrearPropuestaContent: () => null,
}));
vi.mock("@/components/administracion/cobro-nuevo", () => ({
  CobroNuevo: () => null,
}));
const empresaId = "11111111-1111-4111-8111-111111111111";
const clienteId = "22222222-2222-4222-8222-222222222222";
const ordenId = "33333333-3333-4333-8333-333333333333";
const extensionId = "a".repeat(32);
const abrir = (accion: string, extras: Record<string, unknown> = {}) =>
  FormularioWhatsApp({
    searchParams: Promise.resolve({
      empresaId,
      clienteId,
      extensionId,
      accion,
      ...extras,
    }),
  });
function sesion(permisos: string[]) {
  mocks.sesion.mockResolvedValue({
    currentUser: { id: "persona", tenantActual: { id: empresaId, permisos } },
  });
}
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("GRAFO_WHATSAPP_EXTENSION_IDS", extensionId);
  sesion([
    "crm.clientes.ver",
    "comercial.ordenes.gestionar",
    "comercial.ordenes.ver",
    "administracion.cobrar",
  ]);
  mocks.plan.mockResolvedValue({
    funciones: {
      whatsapp_web: true,
      ordenes: true,
      cotizacion: true,
      cobros: true,
    },
  });
  mocks.cliente.mockResolvedValue({ id: clienteId, activo: true });
});
afterEach(() => vi.unstubAllEnvs());
it("acepta creación y ambas formas de pago para la empresa activa", async () => {
  for (const params of [
    abrir("orden"),
    abrir("pago"),
    abrir("pago", { ordenId }),
  ])
    await expect(params).resolves.toBeDefined();
  expect(mocks.cliente).toHaveBeenCalledWith(clienteId);
});
it("rechaza extensiones ajenas, claves repetidas y empresas ajenas antes de consultar la ficha", async () => {
  for (const datos of [
    { extensionId: "b".repeat(32) },
    { clienteId: [clienteId, ordenId] },
    { empresaId: ordenId },
    { ordenId: "../" },
  ])
    await expect(abrir("pago", datos)).rejects.toThrow("404");
  await expect(abrir("orden", { ordenId })).rejects.toThrow("404");
  expect(mocks.cliente).not.toHaveBeenCalled();
});
it("no ofrece un formulario sin función, permiso de escritura o cliente activo", async () => {
  mocks.plan.mockResolvedValueOnce({
    funciones: { ordenes: true, cotizacion: true },
  });
  await expect(abrir("orden")).rejects.toThrow("404");
  mocks.cliente.mockResolvedValueOnce({ id: clienteId, activo: false });
  await expect(abrir("pago")).rejects.toThrow("404");
  sesion(["crm.clientes.ver", "administracion.cobrar.ver"]);
  await expect(abrir("pago")).rejects.toThrow("404");
  await expect(abrir("orden")).rejects.toThrow("404");
});
