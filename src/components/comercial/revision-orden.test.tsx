import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { PropuestaItem } from "@/lib/propuestas";
import type { PrevisionMateriales } from "@/lib/prevision-materiales";
import { PrevisionMaterialesPanel } from "./prevision-materiales-panel";
import { revisarOrden, revisarTrabajos } from "./revision-orden";

function cartel(modo = "DESGLOSADO", horas: number | null = null) {
  return {
    id: "cartel",
    productoNombre: "Cartel de prueba",
    jobContext: {
      trabajoMedida: {
        produccion: true,
        costos: { modo },
        operaciones: [{ horas }],
      },
    },
    cotizacion: {
      pasos: [{ activado: true, materiales: [] }],
      costos: { total: 0 },
    },
  } as unknown as PropuestaItem;
}
const stock = {
  estado: "disponible",
  materiales: [],
} as unknown as PrevisionMateriales;
const contexto = {
  cliente: true,
  canal: true,
  despachoIncompleto: false,
  items: [cartel()],
  trabajos: revisarTrabajos([cartel()]),
  stock,
  errorStock: null,
  verMargenes: true,
  mostrarPagos: true,
  mostrarMateriales: true,
  faltantes: 0,
  entrega: {
    fecha: undefined,
    hoy: "2026-12-12",
    admiteDiferida: true,
    calculando: false,
  },
};
describe("revisión antes de emitir", () => {
  it("no bloquea horas incompletas, insumos manuales ni una fecha diferible", () => {
    const avisos = revisarOrden(contexto);
    expect(avisos.every((a) => a.nivel === "advertencia")).toBe(true);
    expect(avisos.map((a) => a.tab)).toEqual([
      "datos",
      "materiales",
      "productos",
      "costos",
    ]);
    expect(avisos.find((a) => a.campo === "horas")?.productoId).toBe("cartel");
    expect(avisos.find((a) => a.tab === "costos")?.texto).toContain(
      "Margen parcial",
    );
  });
  it("las vistas sin permisos de inventario o márgenes no reciben esos avisos", () => {
    const avisos = revisarOrden({
      ...contexto,
      verMargenes: false,
      mostrarMateriales: false,
    });
    expect(avisos.map((a) => a.tab)).toEqual(["datos", "productos"]);
  });
  it("separa costo global de costo incompleto y quita el aviso al completar horas", () => {
    expect(revisarTrabajos([cartel("TOTAL")])).toMatchObject({
      parciales: [],
      estimados: ["Cartel de prueba"],
      pasosSinHoras: 1,
    });
    expect(revisarTrabajos([cartel("DESGLOSADO", 1)])).toMatchObject({
      parciales: [],
      pasosSinHoras: 0,
    });
  });
  it("identifica cada requisito de emisión sin duplicar el aviso de entrega", () => {
    const avisos = revisarOrden({
      ...contexto,
      cliente: false,
      canal: false,
      despachoIncompleto: true,
      entrega: { ...contexto.entrega, admiteDiferida: false },
      bloqueoPagos: "Excedente",
    });
    expect(
      avisos.filter((a) => a.nivel === "error").map((a) => a.campo ?? a.tab),
    ).toEqual(["cliente", "canal", "datos", "pagos", "fecha"]);
  });
  it("avisa cuando la reposición prevista supera la fecha solicitada", () => {
    const avisos = revisarOrden({
      ...contexto,
      entrega: { ...contexto.entrega, fecha: "2026-12-19" },
      faltantes: 2,
      stock: {
        ...stock,
        estado: "requiere_compra",
        disponibleDesde: "2026-12-21",
      },
    });
    expect(avisos.some((a) => a.texto === "2 materiales con faltantes")).toBe(
      true,
    );
    expect(avisos.some((a) => a.texto.includes("demorar la entrega"))).toBe(
      true,
    );
  });
  it("distingue una entrega vencida del cálculo todavía pendiente", () => {
    expect(
      revisarOrden({
        ...contexto,
        entrega: { ...contexto.entrega, fecha: "2026-12-11" },
      })[0].nivel,
    ).toBe("error");
    expect(
      revisarOrden({
        ...contexto,
        entrega: { ...contexto.entrega, calculando: true },
      })[0].nivel,
    ).toBe("info");
  });
});

describe("previsión sin inventar disponibilidad", () => {
  const material = {
    nombre: "Papel",
    varianteId: "papel",
    necesario: 1,
    libre: 3,
    faltante: 0,
    fuentes: [],
  } as unknown as PrevisionMateriales["materiales"][number];
  function panel(manuales: string[], conPapel = false) {
    return renderToStaticMarkup(
      <PrevisionMaterialesPanel
        data={{ ...stock, materiales: conPapel ? [material] : [] }}
        sinVincular={manuales}
        error={null}
        loading={false}
        onRefresh={() => {}}
      />,
    );
  }
  it("distingue entre cero insumos, verificación parcial y verificación total", () => {
    expect(panel(["Cartel"])).toContain("Stock sin verificar");
    expect(panel(["Cartel"])).not.toContain("Materiales disponibles");
    expect(panel([])).toContain("Sin materiales requeridos");
    expect(panel(["Cartel"], true)).toContain("Stock verificado parcialmente");
    expect(panel([], true)).toContain("Materiales disponibles");
  });
});
