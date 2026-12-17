// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { PermisosProvider } from "@/components/navigation/permisos-provider";
import { proyectarMaterialesCotizados } from "@/lib/prevision-materiales";
import { consolidarCostosOrden } from "@/lib/costos-orden";
import { ejemploMateriales } from "./__fixtures__/materiales-previstos";
import { pasoDePrueba, previsionDePrueba } from "./__fixtures__/produccion-prevista";
import { MaterialesPrevistos } from "./materiales-previstos";
import { useLotesOrden, type LotesOrden } from "./use-lotes-orden";
import { PlanoLoteOrden } from "../produccion/plano-lote-orden";
import { renderToStaticMarkup } from "react-dom/server";

it("simula, aplica, sincroniza las dos rutas, deshace y avisa al editar sin cambiar la venta", async () => {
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
  const props = ejemploMateriales();
  for (const [indice, i] of props.items.entries()) {
    const paso = i.cotizacion.pasos[0];
    Object.assign(paso.materiales![0], { costoTotal: 100, precioUnitario: 100 });
    Object.assign(paso.nestingResult!, { maquina: { id: "prensa", nombre: "Prensa digital" } });
    Object.assign(paso, {
      familiaCodigo: "imprimir",
      costoTotal: 142,
      tiempo: {
        maquinaId: "prensa",
        centroCostoId: "centro",
        tarifaHora: 60,
        costo: 42,
        totalMin: 42,
        setupMin: 10,
        cleanupMin: 2,
        runMin: 30,
      },
    });
    Object.assign(i.cotizacion, {
      costos: {
        tiempoTotal: 42,
        materialesTotal: 100,
        cargosDirectosTotal: 0,
        total: 142,
        unitario: 142,
      },
      pasos: indice
        ? [pasoDePrueba("diseno", "Arte", 10), paso, pasoDePrueba("corte", "Cortar", 15)]
        : [paso, pasoDePrueba("armado", "Terminar", 20)],
    });
  }
  let control: LotesOrden;
  function Ficha({ items }: { items: typeof props.items }) {
    const lotes = useLotesOrden({
      items,
      habilitado: true,
      decimales: 2,
      editando: false,
      distribuidos: new Set(),
      fechasFijadas: new Set(),
    });
    control = lotes;
    return (
      <PermisosProvider permisos={["finanzas.ver_margenes"]}>
        <MaterialesPrevistos
          {...props}
          lotes={lotes}
          items={lotes.items}
          materiales={proyectarMaterialesCotizados(lotes.items)}
          onProducto={() => {}}
        />
      </PermisosProvider>
    );
  }
  const click = (texto: string) =>
    act(async () => {
      const b = [...div.querySelectorAll("button")].find((b) => b.textContent?.trim() === texto);
      expect(b, div.textContent ?? "").toBeDefined();
      b!.click();
    });
  const aplicar = async () => {
    await click("Simular juntos");
    await click("Aplicar aprovechamiento");
  };
  try {
    await act(async () => root.render(<Ficha items={props.items} />));
    await aplicar();
    expect(div.textContent).toContain("Aprovechamiento aplicado");
    expect(control!.pedidos).toHaveLength(1);
    const items = control!.items;
    expect(proyectarMaterialesCotizados(items).necesidades[0].cantidad).toBe(1);
    expect(items.map((i) => i.total)).toEqual(props.items.map((i) => i.total));
    expect(consolidarCostosOrden(items, []).costoTotal).toBe(172);
    const { plan, resultado } = previsionDePrueba(items);
    expect(plan.minutos).toBe(117);
    expect(plan.cargas.find((c) => c.id === "imprimir")).toMatchObject({ pasos: 1, minutos: 72 });
    expect(resultado.get(items[0].id)?.finEstimado?.toISOString()).toBe("2026-12-14T13:42:00.000Z");
    expect(resultado.get(items[1].id)?.finEstimado?.toISOString()).toBe("2026-12-14T13:37:00.000Z");
    const vista = renderToStaticMarkup(<PlanoLoteOrden snapshot={control!.planes[0].lote} />);
    expect(vista).toContain("P1 · Señal de acceso");
    expect(vista).toContain("P2 · Cartel de recepción");
    expect(vista).not.toContain("$");
    await click("Deshacer agrupación");
    expect(control!.items).toBe(props.items);
    expect(proyectarMaterialesCotizados(control!.items).necesidades[0].cantidad).toBe(2);
    await aplicar();
    await act(async () =>
      root.render(<Ficha items={[{ ...props.items[0], cantidad: 2 }, props.items[1]]} />),
    );
    expect(control!.pedidos).toHaveLength(0);
    expect(div.textContent).toContain("Se deshizo");
  } finally {
    await act(async () => root.unmount());
    div.remove();
    vi.unstubAllGlobals();
  }
});
