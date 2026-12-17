import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import PlanificacionProduccionPage from "@/app/(dashboard)/produccion/planificacion/page";
import { tieneCapacidad } from "@/lib/capacidades-server";
import { tienePermiso } from "@/lib/permisos-server";

vi.mock("@/lib/capacidades-server", () => ({ tieneCapacidad: vi.fn() }));
vi.mock("@/lib/permisos-server", () => ({ tienePermiso: vi.fn() }));
const datos = vi.hoisted(() => ({ items: [] as object[] }));
vi.mock("@/lib/tablero-produccion-server", () => ({
  cargarDatosTableroProduccion: () => ({
    initialMeta: { alcance: "completo" },
    initialItems: datos.items,
    estaciones: [],
    diasNoLaborables: [],
    duracionesFamilias: [],
  }),
}));
vi.mock("@/components/navigation/config-regional-provider", () => ({
  useConfigRegional: () => ({ zonaHoraria: "America/Argentina/Buenos_Aires" }),
}));
vi.mock("@/components/notificaciones/notificaciones-provider", () => ({
  useCambiosSistema: () => {},
}));

it.each([
  { permiso: true, paso: "corte", esperado: "corte" },
  { permiso: false, paso: "corte", esperado: undefined },
  { permiso: true, paso: "terminado", esperado: undefined },
  { permiso: true, paso: "ajeno", esperado: undefined },
  { permiso: true, paso: ["corte", "otro"], esperado: undefined },
])(
  "abre únicamente un paso pendiente y visible ($paso, permiso $permiso)",
  async ({ permiso, paso, esperado }) => {
    vi.mocked(tieneCapacidad).mockResolvedValue(true);
    vi.mocked(tienePermiso).mockImplementation(
      async (clave) => clave === "produccion.planificacion.ver" && permiso,
    );
    datos.items = [{ pasos: [
      { id: "corte", estado: "pendiente" },
      { id: "terminado", estado: "hecho" },
    ] }];
    try {
      const pagina = await PlanificacionProduccionPage({
        searchParams: Promise.resolve({ paso }),
      });
      expect(pagina.props.children.props.pasoInicial).toBe(esperado);
    } finally {
      datos.items = [];
    }
  },
);

it.each([
  { planificacion: true, pdf: true, visible: true },
  { planificacion: false, pdf: true, visible: false },
  { planificacion: true, pdf: false, visible: false },
])(
  "muestra el PDF según permiso de Planificación $planificacion y capacidad de PDF $pdf",
  async ({ planificacion, pdf, visible }) => {
    vi.mocked(tieneCapacidad).mockImplementation(
      async (clave) =>
        clave === "planificacion_avanzada" ||
        (clave === "documentos_pdf" && pdf),
    );
    vi.mocked(tienePermiso).mockImplementation(
      async (clave) =>
        clave === "produccion.planificacion.ver" && planificacion,
    );
    const pagina = renderToStaticMarkup(
      await PlanificacionProduccionPage({ searchParams: Promise.resolve({}) }),
    );
    expect(pagina).toContain("Opciones de vista");
    expect(pagina.includes("Descargar PDF de prioridades")).toBe(visible);
  },
);
