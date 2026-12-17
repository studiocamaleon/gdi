// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { PermisosProvider } from "@/components/navigation/permisos-provider";
import { economiaAprovechamiento } from "@/lib/economia-aprovechamiento";
import { MaterialesPrevistos } from "./materiales-previstos";
import { PrevisionMaterialesPanel } from "./prevision-materiales-panel";
import {
  balanceAcomodo,
  gruposCompatibles,
  productoDeOrigen,
  vistasMateriales,
} from "@/lib/aprovechamiento-orden";
import { solicitudPrevisionMateriales } from "@/lib/prevision-materiales";
import { ejemploMateriales } from "./__fixtures__/materiales-previstos";
import { acomodarRectangulos } from "../../../apps/api/src/trabajos-medida/acomodo-rectangular";

function plan() {
  const { items, fuentes, materiales } = ejemploMateriales();
  return vistasMateriales(items, fuentes, materiales);
}
it("suma los orígenes por variante y compara dos placas con una sin alterar la necesidad", () => {
  const { items, materiales } = ejemploMateriales();
  expect(productoDeOrigen("panel-1/componente/2", items)?.id).toBe("panel-1");
  expect(materiales.necesidades[0]).toMatchObject({ cantidad: 2, unidad: "placa" });
  expect(materiales.necesidades[0].origenes).toHaveLength(2);
  const vistas = plan();
  const [g] = gruposCompatibles(vistas);
  expect(g.separado).toBe(2);
  const conjunto = acomodarRectangulos(g.piezas, g.soporte)!;
  expect(conjunto).toMatchObject({ cantidadCalculada: 1, aprovechamientoPct: 81 });
  expect(solicitudPrevisionMateriales(items, materiales).materiales[0].cantidad).toBe(2);
  expect(vistas[0].n.aprovechamientoPct).toBe(40.5);
});

it("compara la longitud de rollo con márgenes y conserva la separación entre piezas", () => {
  const vistas = plan();
  for (const vista of vistas) {
    const { margins, spacing } = vista.n.visualConfig!;
    vista.n = acomodarRectangulos([{ anchoMm: 450, altoMm: 900, cantidad: 1 }], {
      anchoMm: 1000,
      altoMm: null,
      allowRotation: false,
      margins,
      spacing,
    })!;
  }
  const [grupo] = gruposCompatibles(vistas);
  expect(grupo.separado).toBeCloseTo(1.84);
  const combinado = acomodarRectangulos(grupo.piezas, grupo.soporte)!;
  expect(combinado.cantidadCalculada).toBeCloseTo(0.92);
  const [izq, der] = combinado.placements;
  expect(der.xMm - (izq.xMm + izq.widthMm)).toBeGreaterThanOrEqual(5);
});

it("separa un pliego patrón de la tirada y calcula el área sin ocupar", () => {
  const { n } = plan()[0];
  const hoja = { kind: "sheet" as const, widthMm: 1000, heightMm: 1000, count: 7 };
  const balance = balanceAcomodo(
    { ...n, algorithm: "grid-2d-single", substrates: [hoja] },
    (p) => p.widthMm * p.heightMm,
  );
  expect(balance).toMatchObject({ patron: true, util: 0.405, libre: 0.595, superficie: 1 });
});

it("evita mezclar materiales, máquinas, paneles, plantillas, componentes consolidados y márgenes distintos", () => {
  for (const cambiar of [
    (x: ReturnType<typeof plan>[number]) => {
      x.varianteId = "otra";
    },
    (x: ReturnType<typeof plan>[number]) => {
      x.n.maquina!.id = "otra";
    },
    (x: ReturnType<typeof plan>[number]) => {
      x.recurso.maquina = "manual";
    },
    (x: ReturnType<typeof plan>[number]) => {
      x.recurso.estacion = "taller-dos";
    },
    (x: ReturnType<typeof plan>[number]) => {
      x.n.placements[0].panelCount = 2;
    },
    (x: ReturnType<typeof plan>[number]) => {
      x.n.placements[0].meta = { contornos: [] };
    },
    (x: ReturnType<typeof plan>[number]) => {
      x.n.algorithm = "grid-2d-single";
    },
    (x: ReturnType<typeof plan>[number]) => {
      x.n.layoutRegistradoLoteId = "lote";
    },
    (x: ReturnType<typeof plan>[number]) => {
      x.n.visualConfig!.spacing.horizontalMm = 3;
    },
  ]) {
    const v = plan();
    cambiar(v[1]);
    expect(gruposCompatibles(v)).toEqual([]);
  }
});

it("distingue reservado de libre y alerta por la entrega temprana aunque la última sea posterior", () => {
  const props = ejemploMateriales();
  const html = renderToStaticMarkup(<MaterialesPrevistos {...props} onProducto={vi.fn()} />);
  expect(html).toContain("Revisá las entregas");
  expect(html).toContain("Faltante · 1 placa");
  expect(html).toContain("16/12/2026");
  expect(html).not.toContain("19/12/2026");
  expect(html).not.toMatch(/precio|tarifa|\$/i);
  const stock = renderToStaticMarkup(
    <PrevisionMaterialesPanel
      data={props.stock}
      error={null}
      loading={false}
      onRefresh={vi.fn()}
      expandido
    />,
  );
  expect(stock).toContain("Reservado");
  expect(stock).toContain("2 placas");
  expect(stock).toContain("<td>4</td><td>1</td><td>1</td>");
});

it("avisa por la primera entrega parcial y descarta el acomodo conjunto", () => {
  const props = ejemploMateriales();
  const entregas = props.entregas.map((e) => ({ ...e, primeraParcial: "2026-12-15" }));
  const html = renderToStaticMarkup(
    <MaterialesPrevistos {...props} entregas={entregas} onProducto={vi.fn()} />,
  );
  expect(html).toContain("15/12/2026");
  expect(html).not.toContain("Simular juntos");
});

it("si la reposición no tiene fecha marca ambas entregas sin inventar un día", () => {
  const props = ejemploMateriales();
  props.stock.disponibleDesde = null;
  const html = renderToStaticMarkup(<MaterialesPrevistos {...props} onProducto={vi.fn()} />);
  expect(html).toContain("Falta confirmar el abastecimiento");
  expect(html).toContain("19/12/2026");
});

it("permite volver al producto de origen y abrir el gráfico de la variante", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  const div = document.body.appendChild(document.createElement("div"));
  const root = createRoot(div);
  try {
    const onProducto = vi.fn();
    const props = ejemploMateriales();
    for (const i of props.items) {
      Object.assign(i.cotizacion.pasos[0].materiales![0], { costoTotal: 100, precioUnitario: 100 });
    }
    const economia = economiaAprovechamiento(
      vistasMateriales(props.items, props.fuentes, props.materiales),
      p => p.widthMm * p.heightMm, 2, new Set(),
    );
    const montar = (permisos: string[]) => act(async () => root.render(
      <PermisosProvider permisos={permisos}>
        <MaterialesPrevistos {...props} economia={economia} onProducto={onProducto} />
      </PermisosProvider>,
    ));
    await montar(["finanzas.ver_margenes"]);
    const click = (texto: string) =>
      act(async () =>
        [...div.querySelectorAll("button")].find((b) => b.textContent?.trim() === texto)!.click(),
      );
    await click("Cartel de recepción");
    expect(onProducto).toHaveBeenCalledWith("panel-1");
    await click("Ver acomodo");
    expect(div.querySelector("svg")).toBeTruthy();
    await click("Ocultar gráfico");
    expect(div.textContent).not.toContain("Ocultar gráfico");
    await click("Simular juntos");
    expect(div.textContent).toContain("Ahorro potencial de material");
    await montar([]);
    expect(div.textContent).toContain("Cerrar comparación");
    expect(div.textContent).not.toContain("Ahorro potencial de material");
    expect(div.textContent).not.toContain("$");
  } finally {
    await act(async () => root.unmount());
    div.remove();
    vi.unstubAllGlobals();
  }
});
