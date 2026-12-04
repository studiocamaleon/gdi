// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { RendimientoProducto } from "./rendimiento-producto";
import { getRendimientoProducto, type MetaPanel } from "@/lib/panel-api";

vi.mock("@/lib/panel-api", () => ({ getRendimientoProducto: vi.fn() }));
vi.mock("./charts/tremor-charts", () => ({
  TremorSeriesChart: ({
    label,
    variant,
    yAxisWidth,
    annotations,
  }: {
    label: string;
    variant: string;
    yAxisWidth: number;
    annotations?: { periods: Map<string, string> };
  }) => (
    <div
      role="img"
      aria-label={label}
      data-variant={variant}
      data-axis-width={yAxisWidth}
      data-markers={JSON.stringify(Array.from(annotations?.periods ?? []))}
    />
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
  window.localStorage.clear();
  const api = vi.mocked(getRendimientoProducto);
  api.mockResolvedValue([
    {
      fecha: "2025-01-01",
      ventas: 12_000_000,
      ordenes: 1,
      cantidades: { unidad: 20, m2: 1 },
    },
    {
      fecha: "2025-02-01",
      ventas: 13_500_000,
      ordenes: 2,
      cantidades: { unidad: 15 },
      eventosPrecio: [
        { fecha: "2025-02-10", tipo: "aumento" },
        { fecha: "2025-02-18", tipo: "regla" },
      ],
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
    const grafico = () =>
      container.querySelector('[role="img"]')?.getAttribute("data-variant");
    const ancho = () =>
      Number(
        container
          .querySelector('[role="img"]')
          ?.getAttribute("data-axis-width"),
      );
    const anchoImportes = ancho();
    expect(anchoImportes).toBeGreaterThan(64);
    expect(grafico()).toBe("line");
    const marcas = () =>
      container.querySelector('[role="img"]')?.getAttribute("data-markers");
    expect(marcas()).toBe(
      JSON.stringify([["2025-02-01", "2 cambios de precio"]]),
    );
    expect(
      container.querySelector('time[datetime="2025-02-10"]')?.parentElement
        ?.textContent,
    ).toContain("Aumento de precio");
    expect(
      container.querySelector('time[datetime="2025-02-18"]')?.parentElement
        ?.textContent,
    ).toContain("Cambio de regla de precio");
    const barras = Array.from(container.querySelectorAll("button")).find(
      (b) => b.textContent === "Barras",
    )!;
    const consultas = api.mock.calls.length;
    await act(async () => barras.click());
    expect(grafico()).toBe("bar");
    expect(barras.getAttribute("aria-pressed")).toBe("true");
    expect(api).toHaveBeenCalledTimes(consultas);
    expect(ancho()).toBe(anchoImportes);
    await elegir("Mostrar en el gráfico", "m2");
    expect(marcas()).toContain("2 cambios de precio");
    expect(ancho()).toBeLessThan(anchoImportes);
    expect(
      container.querySelector('[role="img"]')?.getAttribute("aria-label"),
    ).toBe("m² por período");
    for (const grupo of ["semana", "dia", "mes"]) {
      await elegir("Agrupar rendimiento por", grupo);
      expect(api).toHaveBeenLastCalledWith("p", grupo, meta.rango);
      expect(grafico()).toBe("bar");
    }
    api.mockResolvedValueOnce([
      {
        fecha: "2025-04-01",
        ventas: 0,
        ordenes: 0,
        cantidades: {},
        eventosPrecio: [{ fecha: "2025-04-01", tipo: "baja" }],
      },
    ]);
    await elegir("Agrupar rendimiento por", "dia");
    expect(marcas()).toContain("Baja de precio");
    expect(container.textContent).toContain("Sin ventas del producto");
    api.mockResolvedValueOnce([]);
    await elegir("Agrupar rendimiento por", "mes");
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(container.textContent).toContain("Sin ventas del producto");
  } finally {
    await act(async () => root.unmount());
    container.remove();
    window.localStorage.clear();
  }
});
