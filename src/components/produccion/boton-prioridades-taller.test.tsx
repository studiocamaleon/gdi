// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { BotonPrioridadesTaller } from "./boton-prioridades-taller";

vi.mock("sonner", () => ({ toast: { info: vi.fn(), error: vi.fn() } }));

let root: Root;
let host: HTMLDivElement;
const consultar = vi.fn();
const descargar = vi.fn();
const boton = () => host.querySelector("button")!;

beforeEach(async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", consultar);
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL = vi.fn(() => "blob:demo");
      static revokeObjectURL = vi.fn();
    },
  );
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    descargar(this.download);
  });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  await act(async () => {
    root.render(<BotonPrioridadesTaller />);
  });
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

it("descarga una sola vez, sin filtros y con la fecha que envía la empresa", async () => {
  vi.useFakeTimers();
  const pdf = new Response("%PDF-1.4", {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition":
        'attachment; filename="prioridades-taller-2026-11-03.pdf"',
    },
  });
  let resolver!: (r: Response) => void;
  consultar.mockReturnValueOnce(
    new Promise<Response>((r) => {
      resolver = r;
    }),
  );
  await act(async () => {
    boton().click();
    boton().click();
  });
  expect(boton().disabled).toBe(true);
  expect(consultar).toHaveBeenCalledTimes(1);
  expect(consultar).toHaveBeenCalledWith(
    "/api/backend/ordenes-trabajo/planificacion/prioridades.pdf",
    expect.objectContaining({ cache: "no-store" }),
  );
  await act(async () => {
    resolver(pdf);
  });
  expect(descargar).toHaveBeenCalledExactlyOnceWith(
    "prioridades-taller-2026-11-03.pdf",
  );
  expect(boton().disabled).toBe(false);
  await act(async () => {
    vi.advanceTimersByTime(1100);
  });
  expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:demo");
});

it.each([
  [204, "No hay órdenes"],
  [401, "sesión venció"],
  [403, "No tenés permiso"],
  [500, "Volvé a intentarlo"],
  [200, "Volvé a intentarlo"],
] as const)(
  "avisa y permite reintentar sin descargar un archivo inválido al recibir %s",
  async (status, aviso) => {
    consultar.mockResolvedValueOnce(
      new Response(status === 204 ? null : "<html/>", { status }),
    );
    await act(async () => {
      boton().click();
    });
    expect(status === 204 ? toast.info : toast.error).toHaveBeenCalledWith(
      expect.stringContaining(aviso),
    );
    expect(descargar).not.toHaveBeenCalled();
    expect(boton().disabled).toBe(false);
  },
);
