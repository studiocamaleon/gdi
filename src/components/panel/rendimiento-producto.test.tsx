// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { RendimientoProducto } from "./rendimiento-producto";
import { getRendimientoProducto, type MetaPanel } from "@/lib/panel-api";

vi.mock("@/lib/panel-api", () => ({ getRendimientoProducto: vi.fn() }));
vi.mock("./charts/tremor-charts", () => ({
  TremorBarChart: ({ label }: { label: string }) => (
    <div role="img" aria-label={label} />
  ),
}));
vi.mock("@/components/design-system/select-field", () => ({
  SelectField: (p: {
    "aria-label": string;
    value: string;
    onChange: (v: string) => void;
    options: { value: string; label: string }[];
  }) => (
    <select
      aria-label={p["aria-label"]}
      value={p.value}
      onChange={(e) => p.onChange(e.target.value)}
    >
      {p.options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}));

it("permite cambiar el gráfico de importe a cantidades y comparar por mes, semana o día", async () => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  const container = document.createElement("div");
  document.body.appendChild(container);
  const root = createRoot(container);
  const meta: MetaPanel = {
    fuente: "OT",
    limites: [],
    sinComparativa: false,
    granularidad: "mes",
    rango: { desde: "2025-01-01", hasta: "2025-04-30" },
    rangoAnterior: { desde: "2024-09-01", hasta: "2024-12-31" },
  };
  const api = vi.mocked(getRendimientoProducto);
  api.mockResolvedValue([
    {
      fecha: "2025-01-01",
      ventas: 1200,
      ordenes: 1,
      cantidades: { unidad: 20, m2: 1 },
    },
    {
      fecha: "2025-02-01",
      ventas: 1350,
      ordenes: 2,
      cantidades: { unidad: 15 },
    },
    { fecha: "2025-03-01", ventas: 0, ordenes: 0, cantidades: {} },
    { fecha: "2025-04-01", ventas: 360, ordenes: 1, cantidades: { unidad: 4 } },
  ]);
  async function elegir(label: string, valor: string) {
    const campo = container.querySelector<HTMLSelectElement>(
      `select[aria-label="${label}"]`,
    )!;
    await act(async () => {
      campo.value = valor;
      campo.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
  try {
    await act(async () =>
      root.render(
        <RendimientoProducto
          productos={[{ clave: "p", codigo: "P", nombre: "Muestra" }]}
          meta={meta}
        />,
      ),
    );
    expect(api).toHaveBeenLastCalledWith("p", "mes", meta.rango);
    expect(container.textContent).toContain("+12,5%");
    expect(container.textContent).toContain("-25%");
    expect(container.textContent).not.toContain("Infinity");
    await elegir("Mostrar en el gráfico", "m2");
    expect(
      container.querySelector('[role="img"]')?.getAttribute("aria-label"),
    ).toBe("m² por período");
    for (const grupo of ["semana", "dia", "mes"]) {
      await elegir("Agrupar rendimiento por", grupo);
      expect(api).toHaveBeenLastCalledWith("p", grupo, meta.rango);
    }
    api.mockResolvedValueOnce([]);
    await elegir("Agrupar rendimiento por", "dia");
    expect(container.textContent).toContain("Sin ventas del producto");
  } finally {
    await act(async () => root.unmount());
    container.remove();
  }
});
