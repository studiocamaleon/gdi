import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PermisosProvider } from "@/components/navigation/permisos-provider";
import { CapacidadesProvider } from "@/components/navigation/capacidades-provider";
import { PROPUESTA_PLANES } from "../../../apps/api/src/plataforma/planes/catalogo-planes";
import type { ResumenData } from "@/lib/panel-api";
import { ResumenEjecutivo } from "./resumen-ejecutivo";

vi.mock("next/navigation", () => ({
  useSearchParams: () =>
    new URLSearchParams("desde=2026-09-01&hasta=2026-09-16"),
}));
const datos: ResumenData = {
  meta: {
    fuente: "Órdenes emitidas",
    limites: ["Costos estimados del trabajo."],
    sinComparativa: true,
    rango: { desde: "2026-09-01", hasta: "2026-09-16" },
    rangoAnterior: { desde: "2026-08-16", hasta: "2026-08-31" },
    granularidad: "dia",
  },
  rentabilidad: {
    ventas: 80.5,
    ventasDeltaPct: null,
    margenBruto: -19.75,
    margenBrutoPct: -24.5,
    contribucion: 50,
    contribucionPct: 62.1,
    puntoEquilibrio: null,
    avancePct: null,
    costoTotal: 100.25,
  },
  produccion: {
    otdPct: null,
    utilizacionPct: null,
    trabajosEnCola: 0,
    diasDeCarga: null,
  },
  serie: [{ fecha: "2026-09-01", monto: 80.5, costo: 100.25 }],
  topClientes: [],
  topProductos: [],
  alertas: [],
};
const render = (
  d = datos,
  permisos = ["reportes.ver", "reportes.ver_resumen"],
  funciones?: Record<string, boolean>,
) =>
  renderToStaticMarkup(
    <PermisosProvider permisos={permisos}>
      <CapacidadesProvider capacidades={{ funciones }}>
        <ResumenEjecutivo d={d} />
      </CapacidadesProvider>
    </PermisosProvider>,
  );

describe("Resumen ejecutivo", () => {
  it("muestra qué órdenes esperan materiales y ofrece sólo acciones autorizadas", () => {
    const alerta: ResumenData["alertas"][number] = {
      id: "emision-materiales", severidad: "atencion", reporte: "produccion",
      titulo: "3 órdenes esperan confirmación de materiales",
      detalle: "Faltan 6 placas de PVC ficticio.",
      ordenesEnEspera: ["A", "B", "C"].map((letra) => ({
        ordenId: letra, numero: "OT-" + letra, detalle: "2 placas de PVC ficticio",
      })),
    };
    const d = { ...datos, alertas: [alerta] };
    const html = render(d, ["comercial.ordenes.ver", "inventario.materiales.ver"]);
    for (const letra of ["A", "B", "C"]) expect(html).toContain(`href="/produccion/ordenes/${letra}"`);
    expect(html).toContain("Faltan 6 placas");
    expect(html).toContain('href="/inventario/materias-primas"');
    expect(render(d, ["comercial.ordenes.ver"])).not.toContain("Revisar inventario");
    expect(render(d)).not.toContain("/produccion/ordenes/");
    alerta.id = "emision-revision";
    expect(render(d, ["comercial.ordenes.ver"])).not.toContain("Reintentar");
    expect(render(d, ["comercial.ordenes.ver", "comercial.ordenes.gestionar"])).toContain("Reintentar procesamiento de OT-A");
  });

  it("identifica a los clientes de la alerta y enlaza las fichas sólo con acceso al CRM", () => {
    const d: ResumenData = {
      ...datos,
      alertas: [{
        id: "clientes-dormidos",
        titulo: "2 clientes recurrentes sin comprar",
        detalle: "Más de 60 días sin comprar.",
        reporte: "comercial",
        severidad: "atencion",
        clientesDormidos: [
          { clienteId: "sur", cliente: "Taller Sur", ultimaCompra: "2026-06-10", diasSinComprar: 98, historico: 2 },
          { clienteId: "norte", cliente: "Taller Norte", ultimaCompra: "2026-06-15", diasSinComprar: 93, historico: 4 },
        ],
      }],
    };
    const html = render(d);
    expect(html).toContain("Taller Sur");
    expect(html).toContain("Taller Norte");
    expect(html).toContain("98 días");
    expect(html).toContain('dateTime="2026-06-15"');
    expect(html).not.toContain("/crm/clientes/");
    const conAcceso = render(d, ["reportes.resumen.ver", "crm.clientes.ver"]);
    expect(conAcceso).toContain('href="/crm/clientes/sur"');
    expect(conAcceso).toContain('href="/crm/clientes/norte"');
  });
  it("la referencia con IVA no cambia la pérdida ni el margen de la serie", () => {
    const html = render({
      ...datos,
      rentabilidad: { ...datos.rentabilidad, ventasConIva: 97.41 },
      serie: [{ fecha: "2026-09-01", monto: 80.5, montoConIva: 97.41, costo: 100.25 }],
    });
    expect(html).toContain("No incluye cargos extra");
    expect(html).toContain("97,41 con IVA");
    expect(html).toContain("-19,75");
    expect(html).not.toContain("-2,84");
  });
  it.each([0, 1, 2])("los enlaces a análisis detallado respetan el plan %s", indice => {
    const html = render(datos, ["reportes.ver", "reportes.ver_resumen", "finanzas.ver_margenes"], PROPUESTA_PLANES[indice].contenido.funciones);
    for (const texto of ["Analizar clientes", "Analizar productos", "Analizar finanzas"])
      expect(html.includes(texto)).toBe(indice !== 0);
    expect(html).toContain("Clientes principales");
    expect(html).toContain("Productos con más ventas");
  });
  it("expone la pérdida con precisión en los datos y mantiene los puntos de exportación", () => {
    const html = render();
    expect(html).toContain("-19,75");
    expect(html).toContain('aria-label="Datos de ventas, costo y margen"');
    expect(html.match(/data-reporte-indicador=/g)).toHaveLength(5);
    expect(html).toContain("Costos estimados del trabajo.");
    expect(html).toContain("Sin período anterior para comparar.");
  });
  it("distingue ausencia de datos de cero ventas y cero cumplimiento", () => {
    const html = render({ ...datos, serie: [] });
    expect(html).toContain("Todavía no hay ventas en este período");
    expect(html).toContain("Sin entregas evaluables");
    expect(html).toContain("Equilibrio aún no calculable");
    expect(html).not.toContain('data-chart="tremor-bar"');
  });
  it("conserva el rango al navegar y no ofrece Finanzas sin permiso", () => {
    const html = render();
    expect(html).toContain(
      "/reportes/clientes?desde=2026-09-01&amp;hasta=2026-09-16",
    );
    expect(html).not.toContain("Analizar finanzas");
    expect(
      render(datos, [
        "reportes.ver",
        "reportes.ver_resumen",
        "finanzas.ver_margenes",
      ]),
    ).toContain("Analizar finanzas");
  });
  it("muestra avances superiores al 100% sin recortar el valor del indicador", () => {
    const html = render({
      ...datos,
      rentabilidad: {
        ...datos.rentabilidad,
        puntoEquilibrio: 40,
        avancePct: 201.25,
        costosFijos: 30,
      },
    });
    expect(html).toContain("201,3%");
    expect(html).toContain("Estructura cubierta");
    expect(html).toContain("Por encima del equilibrio");
  });
});
