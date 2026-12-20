// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { PropuestaItem } from "@/lib/propuestas";
import type { PrevisionMateriales } from "@/lib/prevision-materiales";
import { PrevisionMaterialesPanel } from "./prevision-materiales-panel";
import { revisarOrden, revisarTrabajos } from "./revision-orden";
import { ResumenBar } from "./orden-resumen-financiero";
import { productoDiseno } from "./__fixtures__/orden-diseno";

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
  it.each([
    { id: "cartel", fecha: "2026-12-15" },
    { id: "cartel", fecha: "2026-12-21", primeraParcial: "2026-12-15" },
  ])("avisa por una entrega temprana aunque la última tenga margen ($fecha)", (producto) => {
    const avisos = revisarOrden({
      ...contexto,
      entrega: { ...contexto.entrega, fecha: "2026-12-21", productos: [producto] },
      stock: { ...stock, estado: "requiere_compra", disponibleDesde: "2026-12-15" },
    });
    expect(avisos).toContainEqual(expect.objectContaining({
      tab: "materiales", texto: "La reposición puede demorar la entrega",
    }));
  });
  it("no bloquea horas incompletas, insumos manuales ni una fecha de catálogo diferible", () => {
    const tarjetas = productoDiseno("tarjetas", "Tarjetas", 100, 20000);
    const avisos = revisarOrden({
      ...contexto,
      items: [...contexto.items, tarjetas],
      entrega: {
        ...contexto.entrega,
        productos: [{ id: "cartel", fecha: "2026-12-21" }, { id: "tarjetas" }],
      },
    });
    expect(avisos.every((a) => a.nivel === "advertencia")).toBe(true);
    expect(avisos[0]).toMatchObject({
      productoId: "tarjetas",
      tab: "productos",
    });
  });
  it("no habilita la emisión diferida si falta la fecha de un trabajo a medida", () => {
    const avisos = revisarOrden({
      ...contexto,
      entrega: {
        ...contexto.entrega,
        productos: [{ id: "cartel" }],
      },
    });
    expect(avisos.filter((a) => a.nivel === "error")).toEqual([
      expect.objectContaining({
        productoId: "cartel",
        tab: "productos",
        campo: "fecha",
      }),
    ]);
  });
  it("impide enviar al servidor una fecha vencida cuando la orden se difiere", () => {
    const avisos = revisarOrden({
      ...contexto,
      entrega: {
        ...contexto.entrega,
        productos: [{ id: "cartel", fecha: "2026-12-11" }, { id: "tarjetas" }],
      },
    });
    expect(avisos[0]).toMatchObject({ nivel: "error", productoId: "cartel" });
  });
  it("identifica las secciones de cada aviso y el trabajo con horas pendientes", () => {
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
  it("ubica un producto vencido aunque la última entrega siga vigente", () => {
    const avisos = revisarOrden({
      ...contexto,
      entrega: {
        ...contexto.entrega,
        fecha: "2026-12-21",
        productos: [
          { id: "tarjetas", fecha: "2026-12-21" },
          { id: "cartel", fecha: "2026-12-11" },
        ],
      },
    });
    expect(avisos.filter((a) => a.campo === "fecha")).toEqual([
      expect.objectContaining({
        nivel: "advertencia",
        tab: "productos",
        productoId: "cartel",
      }),
    ]);
  });
  it("da prioridad al producto que no llegaría a tiempo sobre el que tiene poco margen", () => {
    const avisos = revisarOrden({
      ...contexto,
      entrega: {
        ...contexto.entrega,
        fecha: "2026-12-21",
        productos: [
          { id: "tarjetas", fecha: "2026-12-21", plazo: "sin-margen" },
          { id: "cartel", fecha: "2026-12-15", plazo: "tarde" },
        ],
      },
    });
    expect(avisos.find((a) => a.campo === "fecha")).toMatchObject({
      nivel: "advertencia",
      tab: "productos",
      productoId: "cartel",
      texto: expect.stringContaining("producción"),
    });
  });
});

function textoDelResumen(html: string) {
  return new DOMParser().parseFromString(html, "text/html").body.textContent;
}

it("lee el texto del resumen sin confundir una comparación con etiquetas o atributos", () => {
  const html = renderToStaticMarkup(
    <span title="Tamaño > mínimo">{"Cartel < 2 m & vinilo"}</span>,
  );
  expect(textoDelResumen(html)).toBe("Cartel < 2 m & vinilo");
});

it("desglosa la lista, el descuento real y el ajuste unitario de la OT mixta", () => {
  function descontado(
    id: string,
    cantidad: number,
    lista: number,
    neto: number,
  ) {
    const item = productoDiseno(id, id, cantidad, neto);
    item.cotizacion.desglosePrecio = {
      precioNetoTotal: neto,
      descuento: {
        aplicado: true,
        montoTotal: lista / 10,
        netoListaTotal: lista,
      },
    } as NonNullable<PropuestaItem["cotizacion"]["desglosePrecio"]>;
    return item;
  }
  const items = [
    descontado("Cartel", 1, 100000, 90000),
    descontado("Tarjetas", 500, 32580, 29320),
  ];
  const html = renderToStaticMarkup(
    <ResumenBar
      layout="sidebar"
      items={items}
      cargosOrden={[]}
      sinComprobante
    />,
  );
  const texto = textoDelResumen(html);
  expect(texto).toContain("Subtotal de lista$ 132.580,00");
  expect(texto).toContain("Descuento$ -13.258,00");
  expect(texto).toContain("Redondeo por unidad$ -2,00");
  expect(texto).toContain("Total$ 119.320,00");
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
