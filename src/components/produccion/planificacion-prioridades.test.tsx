import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import PlanificacionProduccionPage from "@/app/(dashboard)/produccion/planificacion/page";
import { tieneCapacidad } from "@/lib/capacidades-server";
import { tienePermiso } from "@/lib/permisos-server";

vi.mock("@/lib/capacidades-server", () => ({ tieneCapacidad: vi.fn() }));
vi.mock("@/lib/permisos-server", () => ({ tienePermiso: vi.fn() }));
vi.mock("@/lib/tablero-produccion-server", () => ({
  cargarDatosTableroProduccion: () => ({
    initialMeta: { alcance: "completo" },
    initialItems: [],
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
    const pagina = renderToStaticMarkup(await PlanificacionProduccionPage());
    expect(pagina).toContain("Opciones de vista");
    expect(pagina.includes("Descargar PDF de prioridades")).toBe(visible);
  },
);
