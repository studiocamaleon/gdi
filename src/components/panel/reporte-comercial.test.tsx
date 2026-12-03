// @vitest-environment jsdom
import { renderToStaticMarkup } from "react-dom/server";
import { act } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it, vi } from "vitest";
import type { ComercialPanel, MetaPanel } from "@/lib/panel-api";
import { filasVisibles } from "./reporte-export-button";
import { ReporteComercial } from "./reporte-comercial";
import { getVentasPorProducto } from "@/lib/panel-api";
import { VentasPorProducto } from "./participacion-ventas";

vi.mock("@/lib/panel-api", () => ({ getVentasPorProducto: vi.fn() }));

const datos: ComercialPanel & { meta: MetaPanel } = {
  meta: {
    fuente: "Órdenes emitidas",
    limites: ["Historial de clientes disponible."],
    sinComparativa: true,
    rango: { desde: "2026-09-01", hasta: "2026-09-16" },
    rangoAnterior: { desde: "2026-08-16", hasta: "2026-08-31" },
    granularidad: "dia",
  },
  kpis: {
    ventas: 80.5,
    ventasDeltaPct: null,
    ventasDeltaAnualPct: null,
    ordenes: 2,
    ordenesDeltaPct: null,
    ticketPromedio: 40.25,
    itemsPorOrden: 1.5,
    nuevosClientes: 3,
    clientesDormidos: 7,
  },
  serie: [{ fecha: "2026-09-01", monto: -19.75 }],
  serieTicket: [
    {
      fecha: "2026-09-01",
      ordenes: 2,
      ticketPromedio: 40.25,
      ticketMediana: 20.15,
    },
  ],
  granularidad: "dia",
  rankingClientes: [
    { id: null, nombre: "Cliente de prueba", ordenes: 2, facturado: 80.5 },
  ],
  rankingVendedores: [],
  mixCategoria: [{ nombre: "Gran formato", monto: 80.5, pct: 100 }],
  mixTecnologia: [],
  estacionalidad: [{ categoria: "Gran formato", mes: "2026-09", monto: 80.5 }],
  dormidos: [
    {
      clienteId: null,
      cliente: "Cliente anterior",
      ultimaCompra: "2026-01-15",
      diasSinComprar: 244,
      historico: 6,
    },
  ],
};
const render = (d = datos) => renderToStaticMarkup(<ReporteComercial d={d} />);

describe("Reporte Comercial", () => {
  it("da acceso directo a los tres rankings según el permiso de productos", () => {
    const html = renderToStaticMarkup(<ReporteComercial d={datos} verProductos />);
    const dom = new DOMParser().parseFromString(html, "text/html");
    const accesos = [...dom.querySelectorAll('nav[aria-label="Ir a la distribución de ventas"] a')];
    expect(accesos.map(a => a.textContent)).toEqual(["Canal", "Categoría", "Producto"]);
    for (const a of accesos) expect(dom.querySelector(a.getAttribute("href")!)).not.toBeNull();
    expect(render()).not.toContain('id="ventas-por-producto"');
    expect(render({ ...datos, mixCategoria: [{ nombre: "Ajustes", monto: 0, pct: null }] })).toContain("Las ventas netas del período suman cero");
  });
  it("recorre el ranking por página y busca por código conservando el porcentaje del período", async () => {
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
    const div = document.createElement("div");
    document.body.appendChild(div);
    const root = createRoot(div);
    const api = vi.mocked(getVentasPorProducto);
    const fila = { nombre: "Producto de muestra", codigo: "COD-11", clave: "once", monto: 5, pct: 5 };
    api.mockResolvedValueOnce({ filas: [{ ...fila, codigo: "LIDER", monto: 50, pct: 50 }], hayMas: true })
      .mockResolvedValue({ filas: [fila], hayMas: false });
    const boton = (texto: string) => [...div.querySelectorAll("button")].find(b => b.textContent === texto)!;
    try {
      await act(async () => root.render(<VentasPorProducto rango={datos.meta.rango} />));
      expect(div.querySelector("table")?.textContent).toContain("50%");
      await act(async () => boton("Siguiente").click());
      expect(api).toHaveBeenLastCalledWith(datos.meta.rango, 2, "", expect.any(AbortSignal));
      expect(div.querySelector("table")?.textContent).toContain("5%");
      const input = div.querySelector("input")!;
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "COD-11");
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
      await act(async () => div.querySelector("form")!.requestSubmit());
      expect(api).toHaveBeenLastCalledWith(datos.meta.rango, 1, "COD-11", expect.any(AbortSignal));
      expect(div.querySelector("table")?.textContent).toContain("5%");
      await act(async () => boton("Limpiar").click());
      expect(api).toHaveBeenLastCalledWith(datos.meta.rango, 1, "", expect.any(AbortSignal));
    } finally {
      await act(async () => root.unmount());
      div.remove();
    }
  });
  it("distingue participación en ventas y en órdenes, incluso para el canal sin indicar", () => {
    const html = render({ ...datos, canales: [
      { canal: "whatsapp", ventas: 650, ventasConIva: 650, ventasPct: 65, ordenes: 2, ordenesPct: 40 },
      { canal: null, ventas: 350, ventasConIva: 350, ventasPct: 35, ordenes: 3, ordenesPct: 60 },
    ] });
    for (const texto of ["WhatsApp", "65%", "40%", "Sin indicar"]) expect(html).toContain(texto);
  });
  it("muestra el IVA informado como referencia y lo conserva en la exportación, sin estimarlo", () => {
    const html = render({
      ...datos,
      kpis: { ...datos.kpis, ventasConIva: 89.75, ticketPromedioConIva: 44.88 },
      rankingClientes: [
        { ...datos.rankingClientes[0], facturadoConIva: 89.75 },
      ],
      mixCategoria: [{ ...datos.mixCategoria[0], montoConIva: 89.75 }],
    });
    const document = new DOMParser().parseFromString(html, "text/html");
    expect(
      document.querySelector("[data-reporte-alcance]")?.textContent,
    ).toContain("No incluye cargos extra");
    const kpis = [...document.querySelectorAll("[data-reporte-indicador]")];
    const ventas = kpis.find(
      (k) =>
        k.querySelector("[data-reporte-etiqueta]")?.textContent === "Ventas",
    )!;
    expect(ventas.querySelector("[data-reporte-valor]")?.textContent).toBe(
      "$ 81",
    );
    expect(ventas.querySelector("[data-reporte-iva]")?.textContent).toContain(
      "89,75 con IVA",
    );
    const ordenes = kpis.find(
      (k) =>
        k.querySelector("[data-reporte-etiqueta]")?.textContent === "Órdenes",
    )!;
    expect(ordenes.querySelector("[data-reporte-iva]")).toBeNull();
    const filas = filasVisibles("Comercial", document.body);
    expect(filas.find((f) => f[0] === "Alcance")?.[1]).toContain(
      "No incluye cargos extra",
    );
    expect(filas.find((f) => f[0] === "Ventas")?.[2]).toContain(
      "89,75 con IVA",
    );
    expect(
      filas.find((f) => f[0] === "Cliente de prueba")?.join(" "),
    ).toContain("89,75 con IVA");
    expect(
      filas.some(
        (f) =>
          f.join(" ").includes("80,50 sin IVA ·") &&
          f.join(" ").includes("89,75 con IVA"),
      ),
    ).toBe(true);
    // API previa: no inventar un 21 % ni mostrar NaN mientras se actualiza.
    expect(render()).not.toContain("data-reporte-iva");
  });
  it("diferencia los contadores de clientes de una variación porcentual", () => {
    const html = render();
    expect(html).toContain("Primera compra en el período");
    expect(html).toContain("Recurrentes sin actividad reciente");
    expect(html).not.toContain("+3%");
    expect(html).not.toContain("+7%");
    expect(html).toContain("1,5 ítems por orden");
    expect(html).toContain("Órdenes históricas");
    expect(html).toContain("15 de ene de 2026");
    expect(html.match(/data-reporte-indicador=/g)).toHaveLength(5);
  });
  it("conserva valores negativos, mediana y decimales en tablas exportables aun con un único punto", () => {
    const html = render();
    expect(html).toContain("-19,75");
    expect(html).toContain("20,15");
    expect(html).toContain("Mediana · discontinua");
    expect(html.match(/data-chart="tremor-area"/g)).toHaveLength(2);
    expect(html).toContain('aria-label="Datos de ventas"');
    expect(html).toContain('aria-label="Datos del ticket"');
    expect(html).toContain('data-reporte-exportar="Cliente de prueba"');
    expect(html).toContain("sept 2026");
    expect(html).toContain("Historial de clientes disponible.");
  });
  it("no dibuja historia inventada cuando no hay ventas y conserva la actividad histórica", () => {
    const html = render({
      ...datos,
      serie: [],
      serieTicket: [],
      mixCategoria: [],
      estacionalidad: [],
      dormidos: [],
    });
    expect(html).not.toContain('data-chart="tremor-area"');
    expect(html).toContain("Sin ventas para distribuir");
    expect(html).toContain("Todavía no hay historia de ventas");
    expect(html).toContain("Sin clientes dormidos identificados");
    expect(html).toContain("Cliente de prueba");
  });
  it("mantiene la comparación anual y representa valores cero sin volverlos ausencias", () => {
    const html = render({
      ...datos,
      kpis: { ...datos.kpis, ventasDeltaPct: 0, ventasDeltaAnualPct: -12.5 },
      serie: [{ fecha: "2026-09-01", monto: 0 }],
    });
    expect(html).toContain("-12,5% vs. año anterior");
    expect(html).toContain("vs. período anterior");
    expect(html).toContain('aria-label="Datos de ventas"');
  });
});
