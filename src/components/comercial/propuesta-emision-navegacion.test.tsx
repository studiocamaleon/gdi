// @vitest-environment jsdom
import { act, type ReactNode, type ComponentProps } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cobrosARevisar, recordarCobrosARevisar } from "@/lib/pagos-previstos";
import { CapacidadesProvider } from "@/components/navigation/capacidades-provider";
import { PermisosProvider } from "@/components/navigation/permisos-provider";
import { CargasOtProvider } from "@/components/archivos/cargas-ot-provider";
import * as cargasEmision from "@/lib/archivos-emision";
import * as archivosApi from "@/lib/archivos-api";
import type { Archivo } from "@/lib/archivos";
import { CLIENTE_ESCANEADO_EVENT } from "@/lib/clientes-api";
import type { PropuestaItem } from "@/lib/propuestas";
import { productoDiseno } from "./__fixtures__/orden-diseno";
import { productoRentabilidad } from "./__fixtures__/rentabilidad";
import { ejemploMateriales } from "./__fixtures__/materiales-previstos";
import { productoDePrueba, tallerDePrueba } from "./__fixtures__/produccion-prevista";
import { simularEscenarios, type EntradaEscenarios } from "@/lib/escenarios-ot";
import { proyectarDemoraNuevos } from "@/lib/flujo-produccion";
import type { EntradaDemora, RespuestaDemora } from "@/hooks/use-demora-cotizacion";
import type { CanalPresupuesto } from "./presupuesto-correo-dialog";
import { PanelWhatsApp } from "@/components/whatsapp/panel";
import { PropuestaFicha } from "./propuesta-ficha";
import { offsetDate } from "@/lib/propuestas";
import { getMockOrdenDetalle } from "@/lib/ordenes-trabajo";

const mocks = vi.hoisted(() => ({
  guardar: vi.fn(),
  cambiarTipo: vi.fn(),
  editarOrden: vi.fn(),
  ordenes: vi.fn(),
  plantillas: vi.fn(),
  guardarPlantilla: vi.fn(),
  editorCopia: false,
  orden: vi.fn(),
  revisarCopiado: vi.fn(),
  copiado: false,
  adjunto: null as File | null,
  eta: false,
  conRuta: false,
  conMaterial: false,
  agrupable: false,
  conPrecio: false,
  leerObjetivo: vi.fn(async () => ({ margenPctMin: 30 })),
  guardarObjetivo: vi.fn(async () => ({ margenPctMin: 45 })),
  cotizar: vi.fn(),
  recotizar: vi.fn(),
  finalizado: false,
  puedeEntregar: true,
  crearOrden: vi.fn(),
  guardarBorrador: vi.fn(),
  cambiarEstado: vi.fn(),
  cobrar: vi.fn(),
  entregar: vi.fn(),
  error: vi.fn(),
  emitir: vi.fn(),
  replace: vi.fn(),
  push: vi.fn(),
  confirmar: null as null | ((canal: CanalPresupuesto) => void),
}));
vi.mock("@/lib/plantillas-trabajo-medida", () => ({
  listarPlantillas: mocks.plantillas, guardarPlantilla: mocks.guardarPlantilla, eliminarPlantilla: vi.fn(),
}));
vi.mock("@/lib/centro-copiado-pedidos-api", async (original) => ({
  ...(await original<typeof import("@/lib/centro-copiado-pedidos-api")>()),
  revisarPedidoCopiado: mocks.revisarCopiado,
  estadoPedidoCopiado: vi.fn(async () => null),
}));
vi.mock("@/lib/ordenes-trabajo-api", async (original) => ({
  ...(await original<typeof import("@/lib/ordenes-trabajo-api")>()),
  editarOrdenTrabajoLote: mocks.editarOrden,
  getOrdenesTrabajo: mocks.ordenes,
  getOrdenTrabajo: mocks.orden,
  crearOrdenTrabajo: mocks.guardarBorrador,
  emitirOrdenTrabajo: mocks.crearOrden,
  cambiarEstadoOrdenTrabajo: mocks.cambiarEstado,
}));
vi.mock("@/lib/administracion-api", async (original) => ({
  ...(await original<typeof import("@/lib/administracion-api")>()),
  crearCobro: mocks.cobrar,
  getCobros: vi.fn(async () => []),
}));
vi.mock("@/lib/entrega-api", async (original) => ({
  ...(await original<typeof import("@/lib/entrega-api")>()),
  entregarItems: mocks.entregar,
}));
vi.mock("sonner", () => ({
  toast: {
    success: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
    error: mocks.error,
  },
}));
vi.mock("./pagos-staging-tab", () => ({
  PagosStagingTab: ({
    onAgregar,
    total,
  }: {
    onAgregar: (d: unknown) => void;
    total: number;
  }) => (
    <>
      <button
        onClick={() =>
          onAgregar({
            payload: { montoBruto: total, idempotencyKey: "pago-ficticio" },
            metodoNombre: "Efectivo",
          })
        }
      >
        Pago completo ficticio
      </button>
      <button
        onClick={() =>
          onAgregar({
            payload: {
              montoBruto: total - 0.01,
              idempotencyKey: "pago-parcial",
            },
            metodoNombre: "Efectivo",
          })
        }
      >
        Pago parcial ficticio
      </button>
    </>
  ),
}));
vi.mock("@/lib/productos-servicios-api", async (original) => ({
  ...(await original<typeof import("@/lib/productos-servicios-api")>()),
  recotizarCotizacionItem: mocks.recotizar,
}));
vi.mock("@/lib/eta-api", async (original) => ({
  ...(await original<typeof import("@/lib/eta-api")>()),
  getContextoPrevision: async () => mocks.conRuta ? tallerDePrueba() : ({
    enCola: [],
    estaciones: [],
    medianas: new Map(),
    noLaborables: new Set(),
    ahora: new Date("2026-10-14T15:00:00Z"),
    zona: "America/Argentina/Buenos_Aires",
    tiempoEntrePasosMin: 0,
    margenEtaDias: 0,
  }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: mocks.replace,
    push: mocks.push,
    refresh: vi.fn(),
  }),
}));
vi.mock("@/lib/api", async (original) => ({
  ...(await original<typeof import("@/lib/api")>()),
  apiRequest: vi.fn(async (path: string, opciones: unknown) => {
    if (path === "/cotizaciones/margen-objetivo") return mocks.leerObjetivo();
    if (path === "/reportes/panel/umbrales") return mocks.guardarObjetivo();
    if (path.startsWith("/borradores/")) return mocks.cambiarTipo(path, opciones);
    throw new Error("Sin conexiones externas en esta prueba");
  }),
}));
vi.mock("@/lib/presupuestos-api", async (original) => ({
  ...(await original<typeof import("@/lib/presupuestos-api")>()),
  emitirPresupuesto: mocks.emitir,
}));
vi.mock("@/components/notificaciones/notificaciones-provider", () => ({
  useCambiosSistema: vi.fn(),
}));
vi.mock("./tipo-cambio-documento", () => ({
  TipoCambioDocumentoProvider: ({ children }: { children: ReactNode }) =>
    children,
  useTipoCambioDocumento: () => null,
  useMotorConTipoCambio: () => ({
    cotizarYGuardar: mocks.guardar,
    cotizar: mocks.cotizar,
    recotizarCotizacionItem: mocks.recotizar,
  }),
}));
vi.mock("./agregar-producto-sheet", async (original) => {
  const { AgregarProductoSheet } = await original<typeof import("./agregar-producto-sheet")>();
  function SheetDePrueba(props: ComponentProps<typeof AgregarProductoSheet>) {
    if (props.open && mocks.editorCopia && props.editingItem) {
      const editado = { ...props.editingItem, productoNombre: "Tarjetas adaptadas" };
      return <>
        <button onClick={() => props.onSaveItem?.(editado)}>Guardar copia editada</button>
        <button onClick={() => props.onOpenChange(false)}>Cancelar copia editada</button>
      </>;
    }
    if (props.open) return <AgregarProductoSheet {...props} />;
    const cotizacion = mocks.conMaterial || mocks.agrupable ? ejemploMateriales().items[0].cotizacion : undefined;
    if (mocks.agrupable && cotizacion) {
      Object.assign(cotizacion.pasos[0].materiales![0], { slotCodigo: "soporte", materialNombre: "PVC", costoTotal: 100, precioUnitario: 100 });
      Object.assign(cotizacion.pasos[0], { costoTotal: 120,
        tiempo: { totalMin: 20, setupMin: 0, cleanupMin: 0, runMin: 20, tarifaHora: 60, costo: 20, maquinaId: "mesa" } });
      Object.assign(cotizacion.costos!, { materialesTotal: 100, tiempoTotal: 20, total: 120 });
    }
    return (
      <button
        onClick={() =>
          props.onAddItem({
            ...productoDiseno(
              crypto.randomUUID(),
              "Tarjetas ficticias",
              500,
              50000,
            ),
            motorCodigo: "producto-qa",
            ...(mocks.conPrecio ? { cotizacion: productoRentabilidad("precio", 50000, 30000, 500).cotizacion } : {}),
            ...(mocks.conRuta ? { cotizacion: productoDePrueba().cotizacion } : {}),
            ...(cotizacion ? { cotizacion } : {}),
            archivosPendientes: mocks.adjunto ? [mocks.adjunto] : [],
            jobContext: {
              cantidad: 500,
              ...(mocks.conRuta ? { opcionalesActivados: { corte: true } } : {}),
              ...(mocks.copiado
                ? { _centroCopiado: { paginas: 500, copias: 1, faz: 1 } }
                : {}),
            },
            fechaEntrega: "2099-01-10",
          })
        }
      >
        Agregar producto ficticio
      </button>
    );
  }
  return { AgregarProductoSheet: SheetDePrueba };
});
vi.mock("./canal-venta-selector", () => ({
  CanalVentaSelector: ({ onChange }: { onChange: (canal: string) => void }) => (
    <>
      <button onClick={() => onChange("mostrador")}>Canal de prueba</button>
      <button onClick={() => onChange("web")}>Canal Web de prueba</button>
    </>
  ),
}));
vi.mock("./centro-copiado-sheet", () => ({
  default: ({ onAgregar }: { onAgregar: (items: PropuestaItem[]) => void }) => (
    <button
      onClick={() =>
        onAgregar([
          {
            ...productoDiseno(
              crypto.randomUUID(),
              "Copias ficticias",
              100,
              15000,
            ),
            motorCodigo: "producto-qa",
            listoEnMostrador: mocks.finalizado,
            jobContext: {
              cantidad: 100,
              _centroCopiado: {
                paginas: 100,
                copias: 1,
                faz: 1,
                grupoCargaId: crypto.randomUUID(),
              },
            },
            fechaEntrega: "2099-01-10",
          },
        ])
      }
    >
      Agregar carga de copiado ficticia
    </button>
  ),
}));
vi.mock("./presupuesto-correo-dialog", () => ({
  ElegirCanalPresupuesto: ({
    onEmitir,
  }: {
    onEmitir: (canal: CanalPresupuesto) => void;
  }) => {
    mocks.confirmar = onEmitir;
    return (
      <button onClick={() => onEmitir("whatsapp")}>
        Confirmar emisión de prueba
      </button>
    );
  },
}));

let container: HTMLDivElement, root: Root;
let avisoAlNavegar: boolean[];
function avisoDeSalida() {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}
beforeEach(() => {
  vi.stubGlobal("PointerEvent", MouseEvent);
  vi.clearAllMocks();
  mocks.editorCopia = false;
  mocks.confirmar = null;
  mocks.cambiarTipo.mockReset();
  mocks.copiado = false;
  mocks.adjunto = null;
  mocks.eta = false;
  mocks.conRuta = false;
  mocks.conMaterial = false;
  mocks.agrupable = false;
  mocks.conPrecio = false;
  mocks.leerObjetivo.mockClear();
  mocks.guardarObjetivo.mockClear();
  mocks.finalizado = false;
  mocks.puedeEntregar = true;
  mocks.cobrar.mockResolvedValue({ id: "cobro-ficticio" });
  mocks.entregar.mockResolvedValue({ ordenCerrada: true, entregados: 1 });
  mocks.crearOrden.mockResolvedValue({
    ...getMockOrdenDetalle("mock-0184")!,
    id: "orden-emitida",
    numero: "OT-FICTICIA",
    estado: "finalizada",
    total: 121,
    productos: [{ id: "item-emitido" }],
  });
  mocks.revisarCopiado.mockResolvedValue({ modalidad: "MOTOR" });
  avisoAlNavegar = [];
  mocks.replace.mockImplementation(() => {
    avisoAlNavegar.push(avisoDeSalida());
  });
  mocks.guardar.mockResolvedValue({
    result: { exitoso: true },
    cotizacionId: "cotizacion-qa",
    cotizacionItemId: "snapshot-qa",
  });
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
  HTMLElement.prototype.scrollTo = vi.fn();
  HTMLElement.prototype.scrollIntoView = vi.fn();
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.unstubAllGlobals();
});
async function click(texto: string) {
  const button = [
    ...container.querySelectorAll<HTMLButtonElement>("button"),
  ].find((b) => b.textContent?.trim() === texto);
  expect(button, texto).toBeDefined();
  await act(async () => button!.click());
}
async function verDatos() {
  const tab = [...container.querySelectorAll<HTMLElement>('[role="tab"]')].find(
    (t) => t.getAttribute("aria-label")?.startsWith("Datos"),
  )!;
  expect(tab).toBeDefined();
  await act(async () => tab.click());
}
async function montar(
  orden?: ComponentProps<typeof PropuestaFicha>["orden"],
  currentUser?: ComponentProps<typeof PropuestaFicha>["currentUser"],
  permisos = [
    "comercial.gestionar",
    "finanzas.ver_margenes",
    "administracion.cobrar",
    ...(mocks.puedeEntregar ? ["produccion.tablero.gestionar"] : []),
  ],
  desdePanel = false,
) {
  await act(async () =>
    root.render(
      <CapacidadesProvider
        capacidades={{
          funciones: {
            cotizacion: true,
            ordenes: true,
            presupuestos: true,
            cobros: true,
            tablero: mocks.agrupable,
            eta_capacidad: mocks.eta,
            planificacion_avanzada: mocks.eta && mocks.conRuta,
            reportes_produccion: mocks.conPrecio,
          },
        }}
      >
        <PermisosProvider permisos={permisos}>
          <CargasOtProvider ambito="taller-ficticio/persona-ficticia">
            {desdePanel ? (
              <PanelWhatsApp origen={"chrome-extension://" + "a".repeat(32)}>
                <PropuestaFicha
                  inicio={{clienteId:"cliente-ficticio", tipo:"orden_trabajo", canalVenta:"whatsapp"}}
                  currentUser={currentUser}
                />
              </PanelWhatsApp>
            ) : <PropuestaFicha orden={orden} currentUser={currentUser} />}
          </CargasOtProvider>
        </PermisosProvider>
      </CapacidadesProvider>,
    ),
  );
}

it("suspende los atajos de la orden hasta cerrar Trabajo a medida", async () => {
  await montar(undefined, {
    id: "persona-ficticia",
    email: "prueba@example.test",
    tenantActual: {
      id: "empresa-ficticia",
      nombre: "Empresa de prueba",
      slug: "prueba",
      rol: "operador",
      permisos: ["comercial.trabajos_medida"],
    },
    tenants: [],
  });
  const productos = [...container.querySelectorAll<HTMLElement>('[role="tab"]')].find(
    (tab) => tab.textContent?.includes("Productos"),
  )!;
  await act(async () => productos.click());
  const tabla = container.querySelector('[aria-label="Productos de la orden"]')!;
  expect(tabla.textContent).not.toContain("Trabajo a medida");
  const canvas = vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  try {
    await click("Agregar producto");
  } finally {
    canvas.mockRestore();
  }
  await click("Crear trabajo a medida");
  expect(container.querySelector('[role="dialog"][aria-labelledby="ap-title"]')).toBeNull();
  const dialog = document.querySelector('[role="dialog"]')!;
  expect(dialog.textContent).toContain("Nuevo trabajo a medida");
  const cancelar = [...dialog.querySelectorAll("button")].find(
    (b) => b.textContent === "Cancelar",
  )!;
  await act(async () => cancelar.focus());
  const enviarTecla = async (key: string) => {
    const evento = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
    await act(async () => window.dispatchEvent(evento));
    return evento.defaultPrevented;
  };
  for (const tecla of ["x", "p", "c"]) expect(await enviarTecla(tecla)).toBe(false);
  await act(async () => cancelar.click());
  expect(await enviarTecla("x")).toBe(true);
});

it("al reabrir una tanda conserva materiales y producción en el detalle de costos", async () => {
  const base = getMockOrdenDetalle("mock-0184")!;
  await montar({
    ...base,
    cargos: [],
    cargosDirectos: 0,
    productos: [
      {
        ...base.productos[0],
        id: "item-ficticio",
        cantidad: 1,
        subtotal: 200,
        impuestos: 42,
        total: 242,
        snapshot: {
          productoId: "producto-ficticio",
          rutaAlternativaId: null,
          costoTotal: 120,
          costoUnitario: 120,
          precioTotal: 242,
          precioUnitario: 242,
          jobContext: {
            _centroCopiado: {
              paginas: 1,
              copias: 1,
              faz: 1,
              tandaImpresion: {
                version: 1,
                id: "tanda-ficticia",
                documentos: 1,
                paginas: 1,
                prepara: true,
              },
            },
          },
          resumen: {
            copiadoComercial: { calculoId: "calculo-ficticio" },
            ejecucion: {
              costos: {
                total: 120,
                unitario: 120,
                materialesTotal: 80,
                tiempoTotal: 40,
                cargosDirectosTotal: 0,
              },
            },
          },
          trazabilidad: { pasos: [] },
          precioSnapshots: {
            precioConfig: null,
            impuestos: [],
            comisiones: [],
            precioEspecialCliente: null,
          },
        },
      },
    ],
  });
  const tab = container.querySelector<HTMLElement>(
    '[role="tab"][aria-label="Costos"]',
  )!;
  await act(async () => tab.click());
  expect(
    container.querySelector('[title^="Materiales:"]')?.getAttribute("title"),
  ).toContain("80");
  expect(
    container
      .querySelector('[title^="Centro de costo:"]')
      ?.getAttribute("title"),
  ).toContain("40");
  expect(container.querySelector('[title^="Sin desglosar:"]')).toBeNull();
});
async function preparar() {
  await montar();
  await click("Presupuesto");
  await click("Canal de prueba");
  await act(async () =>
    window.dispatchEvent(
      new CustomEvent(CLIENTE_ESCANEADO_EVENT, {
        detail: {
          id: "cliente-qa",
          nombre: "Cliente ficticio",
          razonSocial: "",
          email: "",
          telefonoCodigo: "",
          telefonoNumero: "",
        },
      }),
    ),
  );
  await click("Agregar producto ficticio");
  expect(avisoDeSalida()).toBe(true);
  await click("Emitir presupuesto");
  expect(mocks.confirmar).not.toBeNull();
}

it("abre el paso de Planificación en otra pestaña sin perder la protección de la OT", async () => {
  await montar();
  await click("Agregar producto ficticio");
  const enlace = document.createElement("a");
  enlace.href = "/produccion/planificacion?paso=corte-demo";
  enlace.target = "_blank";
  enlace.rel = "noopener noreferrer";
  container.append(enlace);
  const abrir = vi.fn((event: Event) => event.preventDefault());
  enlace.addEventListener("click", abrir);
  await act(async () => enlace.click());
  expect(abrir).toHaveBeenCalledOnce();
  expect(document.body.textContent).not.toContain("Descartar y salir");
  expect(avisoDeSalida()).toBe(true);

  enlace.target = "_self";
  await act(async () => enlace.click());
  expect(document.body.textContent).toContain("Descartar y salir");
});

it("permite descargar el PDF sin salir ni perder la protección de cambios", async () => {
  await montar();
  await click("Agregar producto ficticio");
  expect(avisoDeSalida()).toBe(true);
  const enlace = document.createElement("a");
  enlace.href = "blob:http://localhost/tanda-ficticia";
  enlace.download = "Tanda.pdf";
  container.append(enlace);
  let descargaPermitida = false;
  enlace.addEventListener("click", (event) => {
    descargaPermitida = !event.defaultPrevented;
    // JSDOM no descarga: detener únicamente la acción nativa de la prueba.
    event.preventDefault();
  });
  await act(async () => enlace.click());
  expect(descargaPermitida).toBe(true);
  expect(document.body.textContent).not.toContain("Descartar y salir");
  expect(avisoDeSalida()).toBe(true);

  enlace.removeAttribute("download");
  enlace.href = "/produccion/ordenes";
  await act(async () => enlace.click());
  expect(document.body.textContent).toContain("Descartar y salir");
});

it.each(["whatsapp", "correo", "ambos"] as const)(
  "espera la persistencia y abre el detalle sin aviso nativo (%s)",
  async (canal) => {
    let resolver!: (value: unknown) => void;
    mocks.emitir.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolver = resolve;
        }),
    );
    await preparar();
    await act(async () => mocks.confirmar!(canal));
    expect(mocks.emitir).toHaveBeenCalledOnce();
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(avisoDeSalida()).toBe(true);
    await act(async () =>
      resolver({ id: "pres-emitido", numero: "PRES-QA", estado: "enviado" }),
    );
    expect(mocks.replace).toHaveBeenCalledWith(
      `/comercial/presupuestos/pres-emitido${canal === "whatsapp" ? "" : `?correo=${canal}`}`,
    );
    expect(avisoAlNavegar).toEqual([false]);
    expect(avisoDeSalida()).toBe(false);
  },
);

it("si falla, conserva productos, protección y posibilidad de reintentar", async () => {
  mocks.emitir.mockRejectedValueOnce(new Error("Fallo simulado"));
  await preparar();
  await click("Confirmar emisión de prueba");
  expect(mocks.replace).not.toHaveBeenCalled();
  expect(avisoDeSalida()).toBe(true);
  expect(container.textContent).toContain("50.000,00");
  mocks.emitir.mockResolvedValue({
    id: "pres-reintento",
    numero: "PRES-QA",
    estado: "enviado",
  });
  await click("Confirmar emisión de prueba");
  expect(mocks.replace).toHaveBeenCalledWith(
    "/comercial/presupuestos/pres-reintento",
  );
  expect(mocks.emitir.mock.calls[1][0].items).toEqual(
    mocks.emitir.mock.calls[0][0].items,
  );
  expect(avisoAlNavegar).toEqual([false]);
});

it.each([
  { estado: "borrador", advertenciaEnvio: "Canal no disponible" },
  { estado: "pendiente_aprobacion" },
])(
  "un presupuesto persistido $estado abre su detalle sin bloquear la salida",
  async (respuesta) => {
    mocks.emitir.mockResolvedValue({
      id: "pres-guardado",
      numero: "PRES-QA",
      ...respuesta,
    });
    await preparar();
    await click("Confirmar emisión de prueba");
    expect(mocks.replace).toHaveBeenCalledWith(
      "/comercial/presupuestos/pres-guardado",
    );
    expect(avisoAlNavegar).toEqual([false]);
  },
);

it("evita doble emisión y vuelve a proteger si se modifica el formulario tras guardar", async () => {
  let resolver!: (value: unknown) => void;
  mocks.emitir.mockImplementation(
    () =>
      new Promise((resolve) => {
        resolver = resolve;
      }),
  );
  await preparar();
  const confirmar = mocks.confirmar!;
  await act(async () => {
    confirmar("whatsapp");
    confirmar("whatsapp");
  });
  expect(mocks.emitir).toHaveBeenCalledOnce();
  await act(async () =>
    resolver({ id: "pres-unico", numero: "PRES-QA", estado: "enviado" }),
  );
  await act(async () => confirmar("whatsapp"));
  expect(mocks.emitir).toHaveBeenCalledOnce();
  expect(avisoDeSalida()).toBe(false);
  // Cambiar cliente no cambia el contador de cambios sin guardar: sigue
  // habiendo un cliente y un producto, pero es otra revisión del formulario.
  await act(async () =>
    window.dispatchEvent(
      new CustomEvent(CLIENTE_ESCANEADO_EVENT, {
        detail: {
          id: "otro-cliente-qa",
          nombre: "Otro cliente ficticio",
          razonSocial: "",
          email: "",
          telefonoCodigo: "",
          telefonoNumero: "",
        },
      }),
    ),
  );
  expect(avisoDeSalida()).toBe(true);
});

it("no marca guardado si falla la cotización previa y mantiene el aviso de salida", async () => {
  mocks.guardar.mockRejectedValueOnce(
    new Error("No se pudo persistir el producto"),
  );
  await preparar();
  await click("Confirmar emisión de prueba");
  expect(mocks.emitir).not.toHaveBeenCalled();
  expect(mocks.replace).not.toHaveBeenCalled();
  expect(avisoDeSalida()).toBe(true);
});

it("revisa copiado completo y emite con los mismos precios y snapshots revisados", async () => {
  mocks.copiado = true;
  mocks.revisarCopiado.mockResolvedValue({
    modalidad: "TARIFARIO",
    id: "calculo-qa",
    huella: "a".repeat(64),
    cotizacionId: "cotizacion-revisada",
    nombre: "Mostrador ficticio",
    numero: 1,
    calculado: {
      estado: "CALCULADO",
      grupos: [],
      control: { estado: "CUMPLE" },
      terminaciones: [],
    },
    items: [
      {
        anteriorId: "snapshot-qa",
        id: "snapshot-revisado",
        subtotal: 100,
        iva: 21,
        total: 121,
        descuentoMonto: 0,
      },
    ],
  });
  mocks.emitir.mockResolvedValue({
    id: "presupuesto-qa",
    numero: "PRES-QA",
    estado: "enviado",
  });
  await preparar();
  expect(container.textContent).not.toContain("Actualizar precios");
  expect(mocks.revisarCopiado).toHaveBeenCalledOnce();
  expect(mocks.revisarCopiado).toHaveBeenCalledWith(
    expect.objectContaining({
      items: ["snapshot-qa"],
      canalVenta: "mostrador",
    }),
  );
  await click("Confirmar emisión de prueba");
  expect(mocks.guardar).toHaveBeenCalledOnce();
  expect(mocks.emitir).toHaveBeenCalledWith(
    expect.objectContaining({
      cotizacionId: "cotizacion-revisada",
      items: [
        expect.objectContaining({
          cotizacionItemId: "snapshot-revisado",
          subtotal: 100,
          total: 121,
        }),
      ],
    }),
  );
});

function revisionTarifario(items = ["snapshot-qa"]) {
  return {
    modalidad: "TARIFARIO",
    id: "calculo-qa",
    huella: "a".repeat(64),
    cotizacionId: "cotizacion-revisada",
    nombre: "Mostrador ficticio",
    numero: 1,
    calculado: {
      estado: "CALCULADO",
      grupos: [],
      control: { estado: "CUMPLE" },
      terminaciones: [],
    },
    items: items.map((id) => ({
      anteriorId: id,
      id: `${id}-revisado`,
      subtotal: 100,
      iva: 21,
      total: 121,
      descuentoMonto: 0,
    })),
  };
}
it("espera la revisión automática antes de emitir y conserva los precios revisados", async () => {
  let terminar!: (r: unknown) => void;
  let n = 0;
  mocks.guardar.mockImplementation(async () => ({
    result: { exitoso: true },
    cotizacionId: "cotizacion-qa",
    cotizacionItemId: `snapshot-${++n}`,
  }));
  mocks.revisarCopiado.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        terminar = resolve;
      }),
  );
  mocks.emitir.mockResolvedValue({
    id: "presupuesto-qa",
    numero: "PRES-QA",
    estado: "enviado",
  });
  await preparar();
  await click("Agregar carga de copiado ficticia");
  await click("Confirmar emisión de prueba");
  expect(mocks.emitir).not.toHaveBeenCalled();
  await act(async () =>
    terminar(revisionTarifario(["snapshot-1", "snapshot-2"])),
  );
  await click("Confirmar emisión de prueba");
  expect(mocks.guardar).toHaveBeenCalledTimes(2);
  expect(mocks.emitir).toHaveBeenCalledWith(
    expect.objectContaining({
      cotizacionId: "cotizacion-revisada",
      items: expect.arrayContaining([
        expect.objectContaining({
          cotizacionItemId: "snapshot-2-revisado",
          subtotal: 100,
          total: 121,
        }),
      ]),
    }),
  );
});
it("al agregar una carga aplica automáticamente el tarifario y al agregar otra revisa el pedido completo", async () => {
  let n = 0;
  mocks.guardar.mockImplementation(async () => ({
    result: { exitoso: true },
    cotizacionId: "cotizacion-qa",
    cotizacionItemId: `snapshot-${++n}`,
  }));
  mocks.revisarCopiado.mockImplementation(async ({ items }) =>
    revisionTarifario(items),
  );
  await montar();
  await click("Canal de prueba");
  await click("Agregar carga de copiado ficticia");
  expect(mocks.revisarCopiado).toHaveBeenCalledOnce();
  expect(container.textContent).not.toContain("Actualizar precios");
  expect(container.textContent).not.toContain("Reintentar cálculo");
  expect(container.textContent).toContain("121,00");
  await click("Agregar carga de copiado ficticia");
  expect(mocks.revisarCopiado).toHaveBeenCalledTimes(2);
  expect(mocks.revisarCopiado).toHaveBeenLastCalledWith(
    expect.objectContaining({
      items: ["snapshot-2", "snapshot-3"],
      canalVenta: "mostrador",
    }),
  );
  expect(container.textContent).toContain("242,00");
  const quitar = container.querySelector<HTMLButtonElement>(
    '[aria-label="Quitar Copias ficticias"]',
  )!;
  expect(quitar).not.toBeNull();
  await act(async () => quitar.click());
  expect(mocks.revisarCopiado).toHaveBeenCalledTimes(3);
  expect(mocks.revisarCopiado).toHaveBeenLastCalledWith(
    expect.objectContaining({ items: ["snapshot-4"] }),
  );
  expect(container.textContent).toContain("121,00");
});
it("espera el canal y recalcula cuando se elige, sin dar por revisado el precio del motor", async () => {
  mocks.revisarCopiado.mockResolvedValue(revisionTarifario());
  await montar();
  await click("Agregar carga de copiado ficticia");
  expect(mocks.guardar).not.toHaveBeenCalled();
  expect(mocks.revisarCopiado).not.toHaveBeenCalled();
  expect(container.textContent).toContain(
    "Elegí un canal de venta para cotizar las impresiones.",
  );
  await verDatos();
  await click("Canal de prueba");
  expect(mocks.revisarCopiado).toHaveBeenCalledOnce();
  expect(container.textContent).not.toContain("Actualizar precios");
  expect(container.textContent).not.toContain("Reintentar cálculo");
});
it("si cambia el canal durante la revisión descarta la respuesta vieja y procesa el canal nuevo", async () => {
  let terminar!: (r: unknown) => void;
  mocks.revisarCopiado
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          terminar = resolve;
        }),
    )
    .mockResolvedValue({ modalidad: "MOTOR" });
  await montar();
  await click("Canal de prueba");
  await click("Agregar carga de copiado ficticia");
  expect(container.textContent).toContain("Actualizando precios de copiado…");
  await verDatos();
  await click("Canal Web de prueba");
  expect(mocks.revisarCopiado).toHaveBeenCalledOnce();
  await act(async () => terminar(revisionTarifario()));
  expect(mocks.revisarCopiado).toHaveBeenCalledTimes(2);
  expect(mocks.revisarCopiado).toHaveBeenLastCalledWith(
    expect.objectContaining({ canalVenta: "web" }),
  );
  expect(container.textContent).not.toContain(
    "Actualizando precios de copiado…",
  );
  expect(container.textContent).not.toContain("Mostrador ficticio · v1");
});
it("un precio faltante se muestra bloqueado sin reintentar automáticamente ni inventar un precio", async () => {
  mocks.revisarCopiado.mockResolvedValue({
    ...revisionTarifario(),
    id: null,
    items: [],
    calculado: {
      estado: "PRECIO_PENDIENTE",
      grupos: [],
      control: { estado: "NO_VERIFICABLE" },
      terminaciones: [],
    },
  });
  await montar();
  await click("Canal de prueba");
  await click("Agregar carga de copiado ficticia");
  expect(mocks.revisarCopiado).toHaveBeenCalledOnce();
  expect(container.textContent).toContain("Falta un precio en el tarifario");
});
it("un fallo mantiene un aviso visible y permite reintentar explícitamente", async () => {
  mocks.revisarCopiado.mockRejectedValueOnce(
    new Error("Falló la revisión ficticia"),
  );
  await montar();
  await click("Canal de prueba");
  await click("Agregar carga de copiado ficticia");
  expect(mocks.revisarCopiado).toHaveBeenCalledOnce();
  expect(container.textContent).toContain("Falló la revisión ficticia");
  mocks.revisarCopiado.mockResolvedValue(revisionTarifario());
  await click("Reintentar cálculo");
  expect(mocks.revisarCopiado).toHaveBeenCalledTimes(2);
  expect(container.textContent).not.toContain("Falló la revisión ficticia");
  expect(container.textContent).not.toContain("Actualizar precios");
  expect(container.textContent).not.toContain("Reintentar cálculo");
});

it("guarda una fecha manual sin recalcular ni reemplazar el precio acordado", async () => {
  const base = getMockOrdenDetalle("mock-0184")!;
  const producto = {
    ...base.productos[0],
    id: "item-fecha-ficticio",
    cotizacionItemId: "precio-acordado-ficticio",
    fechaEntrega: null,
  };
  const orden = {
    ...base,
    estado: "borrador" as const,
    fechaEntrega: null,
    canalVenta: "mostrador",
    productos: [producto],
  };
  mocks.editarOrden.mockResolvedValue({
    ...orden,
    fechaEntrega: "2099-10-15",
    productos: [{ ...producto, fechaEntrega: "2099-10-15" }],
  });
  await montar(orden);
  await click("Editar orden");
  const expandir = container.querySelector<HTMLButtonElement>(
    `[aria-label="Ver detalle de ${producto.nombre}"]`,
  )!;
  await act(async () => expandir.click());
  const fecha = container.querySelector<HTMLInputElement>(
    `[aria-label="Entrega prevista de ${producto.nombre}"]`,
  )!;
  expect(fecha).not.toBeNull();
  // El evento nativo de date debe registrar también el valor al elegir día en Chrome.
  await act(async () => {
    fecha.value = "2099-10-15";
    fecha.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect(container.textContent).toContain("15/10/2099");
  const guardar = [
    ...container.querySelectorAll<HTMLButtonElement>("button"),
  ].find((b) => b.textContent?.includes("Guardar cambios"))!;
  expect(guardar).toBeDefined();
  await act(async () => guardar.click());
  expect(mocks.guardar).not.toHaveBeenCalled();
  expect(mocks.editarOrden).toHaveBeenCalledWith(
    orden.id,
    expect.objectContaining({
      fechaEntrega: "2099-10-15",
      items: [
        expect.objectContaining({
          id: producto.id,
          cotizacionItemId: producto.cotizacionItemId,
          fechaEntrega: "2099-10-15",
        }),
      ],
    }),
  );
});

it("marca listo en el borrador conservando el snapshot y el precio", async () => {
  const base = getMockOrdenDetalle("mock-0184")!;
  const producto = {
    ...base.productos[0],
    id: "item-listo-ficticio",
    codigo: "SYS-IMPRESION-DOC",
    cotizacionItemId: "precio-acordado-ficticio",
  };
  const orden = {
    ...base,
    estado: "borrador" as const,
    canalVenta: "mostrador",
    productos: [producto],
  };
  mocks.editarOrden.mockResolvedValue({
    ...orden,
    productos: [{ ...producto, listoEnMostrador: true }],
  });
  await montar(orden);
  await click("Editar orden");
  const listo = container.querySelector<HTMLButtonElement>(
    `[aria-label="Marcar producción finalizada: ${producto.nombre}"]`,
  )!;
  expect(listo).not.toBeNull();
  await act(async () => listo.click());
  expect(listo.getAttribute("aria-checked")).toBe("true");
  const guardar = [
    ...container.querySelectorAll<HTMLButtonElement>("button"),
  ].find((b) => b.textContent?.includes("Guardar cambios"))!;
  expect(guardar).toBeDefined();
  await act(async () => guardar.click());
  expect(mocks.guardar).not.toHaveBeenCalled();
  expect(mocks.editarOrden).toHaveBeenCalledWith(
    orden.id,
    expect.objectContaining({
      items: [
        expect.objectContaining({
          id: producto.id,
          cotizacionItemId: producto.cotizacionItemId,
          listoEnMostrador: true,
          total: producto.total,
        }),
      ],
    }),
  );
});

async function seleccionarCliente(id: string) {
  await act(async () =>
    window.dispatchEvent(
      new CustomEvent(CLIENTE_ESCANEADO_EVENT, {
        detail: {
          id,
          nombre: "Cliente ficticio",
          razonSocial: "",
          email: "",
          telefonoCodigo: "",
          telefonoNumero: "",
        },
      }),
    ),
  );
}
it("al elegir cliente después de copiado vuelve al tarifario automáticamente, sin motor genérico", async () => {
  mocks.revisarCopiado.mockImplementation(async ({ items }) =>
    revisionTarifario(items),
  );
  await montar();
  await click("Canal de prueba");
  await click("Agregar carga de copiado ficticia");
  await seleccionarCliente("cliente-nuevo");
  expect(mocks.cotizar).not.toHaveBeenCalled();
  expect(mocks.recotizar).not.toHaveBeenCalled();
  expect(mocks.revisarCopiado).toHaveBeenCalledTimes(2);
  expect(mocks.revisarCopiado).toHaveBeenLastCalledWith(
    expect.objectContaining({ clienteId: "cliente-nuevo" }),
  );
  expect(container.textContent).toContain("121,00");
});
it("conserva la fecha elegida mientras llega la revisión de copiado", async () => {
  let resolver!: (v: unknown) => void;
  mocks.revisarCopiado.mockImplementationOnce(
    () =>
      new Promise((r) => {
        resolver = r;
      }),
  );
  await montar();
  await click("Canal de prueba");
  await click("Agregar carga de copiado ficticia");
  const expandir = container.querySelector<HTMLButtonElement>(
    '[aria-label="Ver detalle de Copias ficticias"]',
  )!;
  await act(async () => expandir.click());
  const fecha = container.querySelector<HTMLInputElement>(
    '[aria-label="Entrega prevista de Copias ficticias"]',
  )!;
  await act(async () => {
    fecha.value = "2099-12-20";
    fecha.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => resolver(revisionTarifario()));
  expect(fecha.value).toBe("2099-12-20");
});
it("si cambia el cliente durante la revisión descarta el cálculo anterior y aplica el último cliente", async () => {
  let resolver!: (v: unknown) => void;
  mocks.revisarCopiado.mockImplementation(async ({ items }) =>
    revisionTarifario(items),
  );
  mocks.revisarCopiado.mockImplementationOnce(
    () =>
      new Promise((r) => {
        resolver = r;
      }),
  );
  await montar();
  await click("Canal de prueba");
  await click("Agregar carga de copiado ficticia");
  await seleccionarCliente("cliente-nuevo");
  await seleccionarCliente("cliente-definitivo");
  await act(async () => resolver(revisionTarifario()));
  expect(mocks.revisarCopiado).toHaveBeenCalledTimes(2);
  expect(mocks.revisarCopiado).toHaveBeenLastCalledWith(
    expect.objectContaining({ clienteId: "cliente-definitivo" }),
  );
  expect(mocks.cotizar).not.toHaveBeenCalled();
  expect(mocks.recotizar).not.toHaveBeenCalled();
  expect(container.textContent).toContain("121,00");
});
async function abrirAviso(texto: string) {
  const aviso = [...container.querySelectorAll<HTMLButtonElement>(
    '[aria-label="Revisión antes de emitir"] button',
  )].find((boton) => boton.textContent?.includes(texto));
  expect(aviso, texto).toBeDefined();
  await act(async () => aviso!.click());
  await act(async () => new Promise<void>((fin) => requestAnimationFrame(() => fin())));
  await act(async () => new Promise<void>((fin) => requestAnimationFrame(() => fin())));
}

it("el resumen lleva al requisito pendiente y al completarlo permite emitir", async () => {
  await montar();
  const panel = () => container.querySelector('[aria-label="Revisión antes de emitir"]')!;
  const emitir = () => [...container.querySelectorAll("button")].find(b => b.textContent === "Emitir OT")!;
  expect(panel().textContent).toContain("3 requisitos");
  expect(emitir().disabled).toBe(true);
  await abrirAviso("Agregá un producto");
  expect(container.querySelector('[aria-label="Datos de la orden"]')).toBeNull();
  await click("Agregar producto ficticio");
  await abrirAviso("Elegí el canal");
  expect(container.querySelector('[aria-label="Datos de la orden"]')).toBeTruthy();
  await click("Canal de prueba");
  expect(panel().textContent).toContain("1 requisito");
  expect(emitir().disabled).toBe(true);
  await seleccionarCliente("cliente-ficticio");
  expect(panel().textContent).toContain("Sin bloqueos");
  expect(panel().textContent).toContain("1 producto · Presencial");
  expect(panel().textContent).toContain("Margen $ 20.000,00");
  expect(emitir().disabled).toBe(false);
  await abrirAviso("Margen");
  expect(container.textContent).toContain("Costo de la orden");
  expect(mocks.crearOrden).not.toHaveBeenCalled();
});

it("abre Producción desde el resumen para ventas y vuelve al producto sin guardar ni emitir", async () => {
  await montar(undefined, undefined, ["comercial.gestionar"]);
  await verTab("Producción");
  expect(container.textContent).toContain("Todavía no hay productos");
  await click("Ir a Productos");
  mocks.conRuta = true;
  await click("Agregar producto ficticio");
  await abrirAviso("Tiempo de taller 1 h 50 min");
  const vista = container.querySelector('[aria-label="Producción prevista"]')!;
  expect(vista.textContent).toContain("Gráfica y montaje");
  expect(vista.textContent).toContain("2 en paralelo");
  expect(vista.textContent).toContain("Opcional activado");
  expect(vista.textContent).not.toMatch(/Elegir operadores|Margen|\$/);
  await click("Ver producto");
  expect(container.querySelector('[aria-label="Producción prevista"]')).toBeNull();
  expect(container.textContent).toContain("Tarjetas ficticias");
  expect(mocks.guardar).not.toHaveBeenCalled();
  expect(mocks.guardarBorrador).not.toHaveBeenCalled();
  expect(mocks.crearOrden).not.toHaveBeenCalled();
  expect(mocks.cobrar).not.toHaveBeenCalled();
});

it("guarda en la ficha el pedido de agrupar con pasos y huella, sin delegar los importes al navegador", async () => {
  mocks.agrupable = true;
  mocks.guardarBorrador.mockResolvedValueOnce({ id: "borrador-lote", productos: [{ id: "a" }, { id: "b" }] });
  await montar(undefined, undefined, ["comercial.gestionar","comercial.ordenes.ver","finanzas.ver_margenes"]);
  await click("Canal de prueba");
  await click("Agregar producto ficticio");
  await click("Agregar producto ficticio");
  await verTab("Materiales");
  await click("Simular juntos");
  await click("Aplicar aprovechamiento");
  expect(container.textContent).toContain("Aprovechamiento aplicado");
  await click("Guardar borrador");
  expect(mocks.error.mock.calls).toEqual([]);
  expect(mocks.guardarBorrador).toHaveBeenCalledWith(expect.objectContaining({
    lotesProduccion: [{ huella: expect.stringMatching(/^[a-f0-9]{16}$/),
      participantes: [{indice:0,rutaPasoId:"paso"},{indice:1,rutaPasoId:"paso"}] }],
  }));
});

it("permite revisar el acomodo cotizado en Materiales aunque el plan no tenga previsión de stock", async () => {
  mocks.conMaterial = true;
  await montar(undefined, undefined, ["comercial.gestionar", "comercial.ordenes.ver"]);
  await click("Agregar producto ficticio");
  await verTab("Materiales");
  const vista = container.querySelector('[aria-label="Consumo y aprovechamiento"]')!;
  expect(vista.textContent).toContain("PVC blanco · 3 mm");
  expect(vista.textContent).toContain("40,5% aprovechado");
  expect(vista.textContent).toContain("La previsión de stock no está habilitada");
  expect(mocks.guardarBorrador).not.toHaveBeenCalled();
  expect(mocks.crearOrden).not.toHaveBeenCalled();
});

it("compara prioridades desde Producción sin emitir, guardar ni cambiar la fecha elegida", async () => {
  mocks.conRuta = true;
  mocks.eta = true;
  const simular = vi.fn(simularEscenarios);
  vi.stubGlobal("Worker", class {
    onmessage?: (evento: { data: unknown }) => void;
    postMessage(entrada: EntradaDemora | EntradaEscenarios) {
      const data = "nuevos" in entrada
        ? proyectarDemoraNuevos(entrada)
        : { resultado: simular(entrada) };
      queueMicrotask(() => this.onmessage?.({ data }));
    }
    terminate() {}
  });
  await montar();
  await click("Canal de prueba");
  await click("Agregar producto ficticio");
  await verTab("Producción");
  await click("Planificación avanzada");
  expect(simular).not.toHaveBeenCalled();
  await click("Comparar escenarios");
  const panel = container.querySelector('[aria-label="Planificación avanzada"]')!;
  expect(simular).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ verDetalle: false }));
  expect(panel.textContent).toContain("Impacto sobre otras órdenes");
  expect(panel.textContent).toContain("10:20");
  const opciones = panel.querySelectorAll<HTMLButtonElement>("[aria-pressed]");
  expect(opciones).toHaveLength(3);
  await act(async () => opciones[1].click());
  expect(opciones[1].getAttribute("aria-pressed")).toBe("true");
  expect(simular).toHaveBeenCalledTimes(1);
  const campo = panel.querySelector<HTMLInputElement>('input[type="date"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(campo, "2026-12-16");
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect(panel.textContent).not.toContain("Impacto sobre otras órdenes");
  await click("Comparar escenarios");
  expect(panel.textContent).toContain("16/12/2026");
  expect(simular.mock.calls[1][0].productos[0].fecha).toBe(simular.mock.calls[0][0].productos[0].fecha);
  expect(mocks.guardar).not.toHaveBeenCalled();
  expect(mocks.guardarBorrador).not.toHaveBeenCalled();
  expect(mocks.crearOrden).not.toHaveBeenCalled();
});

it("muestra los horarios de la misma simulación aunque el plan no incluya previsión de materiales", async () => {
  mocks.conRuta = true;
  mocks.eta = true;
  const calcular = vi.fn(proyectarDemoraNuevos);
  vi.stubGlobal("Worker", class {
    onmessage?: (evento: { data: RespuestaDemora }) => void;
    postMessage(entrada: EntradaDemora) {
      const data = calcular(entrada);
      queueMicrotask(() => this.onmessage?.({ data }));
    }
    terminate() {}
  });
  await montar();
  await click("Canal de prueba");
  await click("Agregar producto ficticio");
  await verTab("Producción");
  const vista = container.querySelector('[aria-label="Producción prevista"]')!;
  expect(vista.textContent).toContain("Prensa digital");
  expect(vista.textContent).toContain("10:20");
  expect(vista.textContent).not.toContain("Consultando disponibilidad");
  expect(calcular).toHaveBeenCalledTimes(1);
  expect(mocks.crearOrden).not.toHaveBeenCalled();
});

it("usa el objetivo compartido, simula y permite volver al producto sin recotizar ni emitir", async () => {
  mocks.conPrecio = true;
  await montar();
  await click("Agregar producto ficticio");
  await verTab("Costos");
  const panel = container.querySelector('[aria-label="Rentabilidad de la orden"]')!;
  expect(panel.textContent).toContain("Objetivo 30%");
  expect(panel.textContent).not.toContain("Editar objetivo");
  await click("Simular descuento");
  const vista = document.querySelector('[aria-label="Impacto en la orden"]')!;
  expect(vista.textContent).toContain("Descuento máximo estimado");
  const usar = Array.from(vista.querySelectorAll("button")).find(b => b.textContent === "Usar límite")!;
  await act(async () => usar.click());
  expect(document.body.textContent).toContain("La orden alcanza el objetivo");
  const porcentaje = document.querySelector<HTMLInputElement>('[role="dialog"] input[type="number"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(porcentaje, "60");
    porcentaje.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect(document.body.textContent).toContain("La orden daría pérdida");
  const cancelar = [...document.querySelectorAll("button")].find(b => b.textContent === "Cancelar")!;
  await act(async () => cancelar.click());
  await click("Ir al producto");
  expect(container.querySelector('[aria-label="Rentabilidad de la orden"]')).toBeNull();
  expect(mocks.cotizar).not.toHaveBeenCalled();
  expect(mocks.recotizar).not.toHaveBeenCalled();
  expect(mocks.crearOrden).not.toHaveBeenCalled();
});

it("sólo cambia el objetivo con permisos y al confirmar el cambio de empresa", async () => {
  mocks.conPrecio = true;
  await montar(undefined, undefined, ["comercial.gestionar", "finanzas.ver_margenes", "reportes.resumen.ver"]);
  await click("Agregar producto ficticio");
  await verTab("Costos");
  await click("Editar objetivo");
  const input = container.querySelector<HTMLInputElement>('[aria-label="Margen objetivo"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "45");
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect(mocks.guardarObjetivo).not.toHaveBeenCalled();
  await click("Guardar objetivo");
  expect(mocks.guardarObjetivo).toHaveBeenCalledTimes(1);
  expect(container.textContent).toContain("Objetivo 45%");
  expect(container.textContent).toContain("Margen bajo");
  expect(mocks.crearOrden).not.toHaveBeenCalled();
});

it("no expone el margen ni enlaces a Costos si el rol sólo vende", async () => {
  await montar(undefined, undefined, ["comercial.gestionar"]);
  await click("Canal de prueba");
  await click("Agregar producto ficticio");
  const panel = container.querySelector('[aria-label="Revisión antes de emitir"]')!;
  expect(panel.textContent).toContain("1 producto · Presencial");
  expect(panel.textContent).not.toMatch(/margen|costos|20\.000/i);
  expect(mocks.leerObjetivo).not.toHaveBeenCalled();
  expect(container.querySelector('[role="tab"][aria-label^="Costos"]')).toBeNull();
});

it("el aviso abre la fecha del producto y al borrarla no impone una fecha por defecto", async () => {
  mocks.eta = true;
  vi.stubGlobal("Worker", class {
    postMessage() {}
    terminate() {}
  });
  await montar();
  await click("Canal de prueba");
  await seleccionarCliente("cliente-ficticio");
  await click("Agregar producto ficticio");
  await verDatos();
  await abrirAviso("entrega");
  const campo = container.querySelector<HTMLInputElement>('[aria-label="Entrega prevista de Tarjetas ficticias"]')!;
  expect(campo).toBeTruthy();
  expect(document.activeElement).toBe(campo);
  const cambiar = (valor: string) => act(async () => {
    campo.value = valor;
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await cambiar("2099-10-15");
  expect(container.querySelector("aside")?.textContent).toContain("15/10/2099");
  await cambiar("");
  expect(campo.value).toBe("");
  expect(container.querySelector("aside")?.textContent).toContain("Por confirmar");
  await click("Emitir OT");
  expect(mocks.crearOrden).toHaveBeenCalledWith(expect.objectContaining({
    diferirFechaEntrega: true, fechaEntrega: undefined, items: [expect.objectContaining({ fechaEntrega: undefined })],
  }));
});

it("guarda sin cliente ni fecha una OT en borrador con el cálculo en curso", async () => {
  mocks.eta = true;
  vi.stubGlobal("Worker", class {
    postMessage() {}
    terminate() {}
  });
  mocks.guardarBorrador.mockResolvedValueOnce({
    id: "borrador-prueba",
    productos: [{ id: "producto-prueba" }],
  });
  await montar();
  await click("Canal de prueba");
  await click("Agregar producto ficticio");
  await click("Guardar borrador");
  expect(mocks.guardarBorrador).toHaveBeenCalledWith(expect.objectContaining({
    estado: "borrador", clienteId: undefined, diferirFechaEntrega: true,
    fechaEntrega: undefined, items: [expect.objectContaining({ fechaEntrega: undefined })],
  }));
  expect(mocks.crearOrden).not.toHaveBeenCalled();
  expect(mocks.cobrar).not.toHaveBeenCalled();
  expect(mocks.push).toHaveBeenCalledWith("/produccion/ordenes/borrador-prueba");
});

it.each([false, true])("emite con el cálculo detenido y respeta la fecha manual si el vendedor la fija (%s)", async (pactada) => {
  mocks.eta = true;
  vi.stubGlobal("Worker", class {
    postMessage() {}
    terminate() {}
  });
  await montar();
  await click("Canal de prueba");
  await seleccionarCliente("cliente-ficticio");
  await click("Agregar producto ficticio");
  const emitir = () => [...container.querySelectorAll<HTMLButtonElement>("button")]
    .find((b) => b.textContent === "Emitir OT")!;
  expect(emitir().disabled).toBe(false);
  if (!pactada) {
    expect(container.querySelector("aside")?.textContent).toContain("Por confirmar");
    await act(async () => emitir().click());
    expect(mocks.crearOrden).toHaveBeenCalledWith(expect.objectContaining({
      diferirFechaEntrega: true, fechaEntrega: undefined, items: [expect.objectContaining({ fechaEntrega: undefined })],
    }));
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith("/produccion/ordenes/orden-emitida?emitida=1");
    return;
  }
  await verTab("Productos");
  const expandir = container.querySelector<HTMLButtonElement>('[aria-label="Ver detalle de Tarjetas ficticias"]')!;
  await act(async () => expandir.click());
  const fecha = container.querySelector<HTMLInputElement>('[aria-label="Entrega prevista de Tarjetas ficticias"]')!;
  await act(async () => {
    fecha.value = "2099-10-15";
    fecha.dispatchEvent(new Event("input", { bubbles: true }));
  });
  expect(container.querySelector("aside")?.textContent).toContain("15/10/2099");
  expect(emitir().disabled, emitir().title + ", fecha " + fecha.value).toBe(false);
  await act(async () => emitir().click());
  expect(mocks.crearOrden).toHaveBeenCalledWith(expect.objectContaining({ fechaEntrega: "2099-10-15" }));
  expect(mocks.push).toHaveBeenCalledWith("/produccion/ordenes/orden-emitida?emitida=1");
});

it("no borra la fecha de copiado cuando ETA todavía no puede estimar el trabajo", async () => {
  mocks.eta = true;
  mocks.revisarCopiado.mockImplementation(async ({ items }) =>
    revisionTarifario(items),
  );
  await montar();
  await click("Canal de prueba");
  await click("Agregar carga de copiado ficticia");
  const expandir = container.querySelector<HTMLButtonElement>(
    '[aria-label="Ver detalle de Copias ficticias"]',
  )!;
  await act(async () => expandir.click());
  const fecha = container.querySelector<HTMLInputElement>(
    '[aria-label="Entrega prevista de Copias ficticias"]',
  )!;
  expect(fecha.value).toBe("2099-01-10");
  expect(container.querySelector("aside")?.textContent).toContain("Por confirmar");
  await click("Usar esta fecha");
  expect(container.querySelector("aside")?.textContent).toContain("10/01/2099");
});

async function verTab(nombre: string) {
  const tab = [...container.querySelectorAll<HTMLElement>('[role="tab"]')].find(
    (t) => t.getAttribute("aria-label")?.startsWith(nombre),
  )!;
  expect(tab).toBeDefined();
  await act(async () => tab.click());
}
async function opcionComercial(texto: string) {
  const boton = [...document.querySelectorAll<HTMLButtonElement>("button")].find(
    (b) => b.getAttribute("aria-label") === texto || b.textContent?.trim().startsWith(texto),
  );
  expect(boton, texto).toBeDefined();
  expect(boton!.disabled, texto).toBe(false);
  await act(async () => boton!.click());
}
function simularMotor() {
  mocks.cotizar.mockImplementation(async ({ jobContext: { cantidad } }) => ({
    exitoso: true,
    cotizacion: {
      ...productoRentabilidad("producto-qa", cantidad * 85, cantidad * 60, cantidad).cotizacion,
      productoNombre: "Tarjetas ficticias",
    },
  }));
}
it("duplica sin guardar y compara cantidades sin tocar el producto original", async () => {
  simularMotor();
  await montar();
  await click("Canal de prueba");
  await seleccionarCliente("comprador-qa");
  await click("Agregar producto ficticio");
  await verTab("Productos");
  const contar = () =>
    container.querySelectorAll('[aria-label="Opciones de Tarjetas ficticias"]').length;
  await opcionComercial("Opciones de Tarjetas ficticias");
  await opcionComercial("Duplicar producto");
  await opcionComercial("Cotizar selección");
  expect(contar()).toBe(1);
  expect(mocks.cotizar.mock.calls[0][0]).toMatchObject({
    clienteId: "comprador-qa",
    productoId: "producto-qa",
    jobContext: { cantidad: 500 },
  });
  await opcionComercial("Agregar copia");
  expect(contar()).toBe(2);
  await opcionComercial("Opciones de Tarjetas ficticias");
  await opcionComercial("Comparar cantidades");
  await opcionComercial("Comparar precios");
  expect(mocks.cotizar.mock.calls.map(([r]) => r.jobContext.cantidad)).toEqual([500, 500, 1000, 2500]);
  expect(document.body.textContent).not.toContain("Costo y margen");
  const privado = [...document.querySelectorAll("label")].find((l) =>
    l.textContent?.includes("Ver costos y margen"),
  );
  await act(async () => privado!.querySelector("input")!.click());
  expect(document.body.textContent).toContain("Costo y margen");
  await opcionComercial("Usar cantidad 1000");
  expect(contar()).toBe(2);
  const tabla = container.querySelector('[aria-label="Productos de la orden"]')!;
  expect(tabla.textContent).toContain("1.000");
  expect(tabla.textContent).toContain("500");
  expect(mocks.guardar).not.toHaveBeenCalled();
  expect(mocks.recotizar).not.toHaveBeenCalled();
});

it("guarda un grupo en una orden borrador sin regenerar el precio", async () => {
  const base = getMockOrdenDetalle("mock-0184")!;
  const producto = { ...base.productos[0], id: "articulo-qa", cotizacionItemId: "precio-qa" };
  const orden = {
    ...base,
    estado: "borrador" as const,
    canalVenta: "mostrador",
    productos: [producto],
  };
  mocks.editarOrden.mockResolvedValue({
    ...orden,
    productos: [{ ...producto, grupoComercial: "Sucursal Norte" }],
  });
  await montar(orden);
  await click("Editar orden");
  await verTab("Productos");
  await opcionComercial(`Opciones de ${producto.nombre}`);
  await opcionComercial("Agrupar por proyecto");
  const campo = document.querySelector<HTMLInputElement>('[placeholder="Ej. Sucursal centro"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(
      campo,
      "Sucursal Norte",
    );
    campo.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await opcionComercial("Asignar grupo");
  expect(container.textContent).toContain("Sucursal Norte");
  await opcionComercial("Guardar cambios");
  expect(mocks.editarOrden).toHaveBeenCalledWith(
    orden.id,
    expect.objectContaining({
      items: [
        expect.objectContaining({
          id: producto.id,
          conservar: true,
          grupoComercial: "Sucursal Norte",
          cotizacionItemId: "precio-qa",
        }),
      ],
    }),
  );
  expect(mocks.guardar).not.toHaveBeenCalled();
});

it.each([true, false])(
  "importa con precios actuales y filtra por cliente sólo al repetir (%s)",
  async (repetir) => {
    simularMotor();
    const base = getMockOrdenDetalle("mock-0184")!;
    const origen = {
      ...base,
      id: "orden-qa",
      clienteId: "comprador-qa",
      numero: "OT-HISTORICA",
      productos: [
        {
          ...base.productos[0],
          id: "item-origen",
          cotizacionItemId: "precio-viejo",
          snapshot: {
            productoId: "producto-qa",
            jobContext: { cantidad: 500, notasProduccion: "Texto anterior", tipoCambioId: "viejo" },
            precioSnapshots: {},
            resumen: {},
          },
        },
      ],
    };
    mocks.ordenes.mockResolvedValue({ data: [origen], pages: 1 });
    mocks.orden.mockResolvedValue(origen);
    await montar();
    await click("Canal de prueba");
    await seleccionarCliente("comprador-qa");
    await verTab("Productos");
    await opcionComercial("Reutilizar y agrupar");
    await opcionComercial(repetir ? "Repetir pedido" : "Importar de otra OT");
    await act(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    expect(mocks.ordenes.mock.calls.at(-1)?.[0].clienteId).toBe(repetir ? "comprador-qa" : undefined);
    await opcionComercial("OT-HISTORICA");
    if (!repetir)
      await act(async () =>
        document.querySelector<HTMLInputElement>('[role="dialog"] fieldset input')!.click(),
      );
    await opcionComercial("Cotizar selección");
    expect(mocks.cotizar.mock.calls[0][0].jobContext).toEqual({ cantidad: 500 });
    await opcionComercial("Agregar productos (1)");
    expect(container.querySelector('[aria-label="Opciones de Tarjetas ficticias"]')).not.toBeNull();
    expect(mocks.guardar).not.toHaveBeenCalled();
    expect(mocks.recotizar).not.toHaveBeenCalled();
  },
);

it.each([false, true])("editar la copia sólo cambia la lista al confirmar (%s)", async (confirmar) => {
  simularMotor();
  mocks.editorCopia = true;
  await montar();
  await click("Agregar producto ficticio");
  await verTab("Productos");
  await opcionComercial("Opciones de Tarjetas ficticias");
  await opcionComercial("Duplicar producto");
  await opcionComercial("Cotizar selección");
  await opcionComercial("Editar copia");
  await click(confirmar ? "Guardar copia editada" : "Cancelar copia editada");
  expect(container.querySelectorAll('[aria-label="Opciones de Tarjetas ficticias"]')).toHaveLength(1);
  expect(container.querySelectorAll('[aria-label="Opciones de Tarjetas adaptadas"]')).toHaveLength(
    confirmar ? 1 : 0,
  );
  expect(mocks.guardar).not.toHaveBeenCalled();
});
it("impide agregar resultados parciales y permite reintentar la cotización fallida", async () => {
  simularMotor();
  mocks.cotizar.mockResolvedValueOnce({
    exitoso: false,
    errores: [{ mensaje: "Falta papel para esta medida" }],
  });
  await montar();
  await click("Agregar producto ficticio");
  await verTab("Productos");
  await opcionComercial("Opciones de Tarjetas ficticias");
  await opcionComercial("Duplicar producto");
  await opcionComercial("Cotizar selección");
  expect(document.body.textContent).toContain("Falta papel para esta medida");
  expect(document.body.textContent).not.toContain("Agregar copia");
  await opcionComercial("Cotizar selección");
  await opcionComercial("Agregar copia");
  expect(container.querySelectorAll('[aria-label="Opciones de Tarjetas ficticias"]')).toHaveLength(2);
});
it("ofrece plantillas para trabajos manuales sin guardar el acuerdo de la orden de origen", async () => {
  const base = getMockOrdenDetalle("mock-0184")!;
  const trabajo = {
    nombre: "Manual de prueba",
    descripcion: "Referencia",
    cantidad: 1,
    unidad: "unidad",
    precio: 500,
    clienteId: "viejo",
    cotizacionId: "origen",
    descuento: { tipo: "MONTO", valor: 50 },
    operaciones: [],
    costos: { materiales: 0, otros: [] },
  };
  const orden = {
    ...base,
    estado: "borrador" as const,
    canalVenta: "mostrador",
    productos: [
      {
        ...base.productos[0],
        id: "manual",
        cotizacionItemId: "precio-manual",
        nombre: trabajo.nombre,
        codigo: "A-MEDIDA",
        snapshot: {
          productoId: null,
          jobContext: { trabajoMedida: trabajo },
          precioSnapshots: {},
          resumen: {},
        },
      },
    ],
  };
  mocks.plantillas.mockResolvedValue([]);
  mocks.guardarPlantilla.mockResolvedValue({ id: "plantilla" });
  await montar(orden as unknown as NonNullable<ComponentProps<typeof PropuestaFicha>["orden"]>, {
    id: "persona-ficticia",
    email: "ficticio@example.test",
    tenants: [],
    tenantActual: {
      id: "empresa-ficticia",
      nombre: "Ficticia",
      slug: "prueba",
      rol: "operador",
      permisos: ["comercial.trabajos_medida"],
    },
  });
  await click("Editar orden");
  await verTab("Productos");
  await opcionComercial("Opciones de Manual de prueba");
  await opcionComercial("Guardar como plantilla");
  await opcionComercial("Guardar plantilla");
  const modelo = mocks.guardarPlantilla.mock.calls[0][1];
  expect(modelo.nombre).toBe(trabajo.nombre);
  expect(modelo.clienteId).toBeUndefined();
  expect(modelo.cotizacionId).toBeUndefined();
  expect(modelo.descuento).toBeUndefined();
  expect(mocks.editarOrden).not.toHaveBeenCalled();
});
it("oculta costos y plantillas sin los permisos correspondientes", async () => {
  simularMotor();
  await montar(undefined, undefined, ["comercial.ordenes.gestionar"]);
  await click("Agregar producto ficticio");
  await verTab("Productos");
  await opcionComercial("Reutilizar y agrupar");
  const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')!;
  expect(dialog().textContent).not.toContain("Plantillas a medida");
  await act(async () => dialog().querySelector<HTMLButtonElement>('[aria-label="Cerrar"]')!.click());
  await opcionComercial("Opciones de Tarjetas ficticias");
  await opcionComercial("Comparar cantidades");
  await opcionComercial("Comparar precios");
  expect(dialog().textContent).not.toContain("Ver costos y margen");
  expect(dialog().textContent).not.toContain("Costo y margen");
});
const verPagos = () => verTab("Pagos");

it.each([
  { estado: "produccion", cobrar: true, adjuntar: true, permisos: ["administracion.cobrar", "comercial.ordenes.gestionar"] },
  { estado: "entregada", cobrar: true, adjuntar: false, permisos: ["administracion.cobrar.gestionar"] },
  { estado: "produccion", cobrar: false, adjuntar: true, permisos: ["produccion.tablero.ver", "produccion.ejecutar"] },
  { estado: "produccion", cobrar: false, adjuntar: false, permisos: [] },
  { estado: "cancelada", cobrar: false, adjuntar: false, permisos: ["administracion.cobrar", "comercial.ordenes.gestionar"] },
] as const)("acciones directas en $estado con $permisos", async ({ estado, cobrar, adjuntar, permisos }) => {
  const orden = { ...getMockOrdenDetalle("mock-0184")!, estado, total: 1000, cobradoTotal: 0 };
  const arte: Archivo = {
    id: "arte-ficticio", scope: "ORDEN_ITEM", nombre: "Arte final.pdf",
    mimeType: "application/pdf", bytes: 120, publico: false,
    descripcion: null, autogeneradoPor: null, esImagen: false,
    createdAt: "2026-10-10", subidoPor: null,
  };
  const datos = vi.spyOn(archivosApi, "getArchivosDeOrden").mockResolvedValue({
    documento: [],
    items: [{ itemId: "item-ficticio", nombre: "Cartel", archivos: [arte] }],
  });
  const subir = vi.spyOn(archivosApi, "subirArchivo").mockResolvedValue({ ...arte, id: "adjunto-ficticio", nombre: "Nuevo.pdf" });
  try {
    await montar(orden, undefined, ["acceso.por_vista", "comercial.ordenes.ver", "administracion.comprobantes.ver", ...permisos]);
    const destino = 'a[href="/administracion/cobros/nuevo?ordenId=' + orden.id + '"]';
    await verPagos();
    expect(Boolean(container.querySelector(destino))).toBe(cobrar);
    await verTab("Comprobantes");
    expect(Boolean(container.querySelector(destino))).toBe(cobrar);
    await verTab("Archivos");
    const controles = container.querySelectorAll<HTMLInputElement>('input[type="file"]');
    expect(controles).toHaveLength(adjuntar ? 2 : 0);
    expect(container.querySelector('button[title="Eliminar"]')).toBeNull();
    if (adjuntar) {
      for (const [index, input] of Array.from(controles).entries()) {
        const file = new File(["PDF ficticio"], "Nuevo.pdf", { type: "application/pdf" });
        Object.defineProperty(input, "files", { value: [file] });
        await act(async () => input.dispatchEvent(new Event("change", { bubbles: true })));
        expect(subir).toHaveBeenCalledWith(file, expect.objectContaining(
          index === 0 ? { scope: "ORDEN", entidadId: orden.id } : { scope: "ORDEN_ITEM", entidadId: "item-ficticio" },
        ), expect.any(Function), expect.any(AbortSignal));
      }
      expect(container.textContent).toContain("Nuevo.pdf");
      expect(mocks.editarOrden).not.toHaveBeenCalled();
    }
  } finally {
    datos.mockRestore();
    subir.mockRestore();
  }
});

async function prepararCopiadoFinalizado() {
  mocks.finalizado = true;
  mocks.revisarCopiado.mockImplementation(async ({ items }) =>
    revisionTarifario(items),
  );
  await montar();
  await click("Canal de prueba");
  await seleccionarCliente("cliente-ficticio");
  await click("Agregar carga de copiado ficticia");
}
it("emite desde el panel con el cliente del chat y canal WhatsApp sin navegar al sistema", async () => {
  mocks.finalizado = true;
  mocks.revisarCopiado.mockImplementation(async ({ items }) => revisionTarifario(items));
  await montar(undefined, undefined, undefined, true);
  expect(container.textContent).toContain("WhatsApp");
  expect(container.textContent).not.toContain("Canal de prueba");
  await click("Agregar carga de copiado ficticia");
  await verPagos();
  await click("Pago completo ficticio");
  await click("Emitir y entregar");
  expect(mocks.crearOrden).toHaveBeenCalledOnce();
  expect(mocks.crearOrden).toHaveBeenCalledWith(expect.objectContaining({
    clienteId: "cliente-ficticio",
    canalVenta: "whatsapp",
  }));
  expect(mocks.push).not.toHaveBeenCalled();
  expect(container.textContent).toContain("Volver al chat");
});

it("exige el 100% antes de emitir y entregar; un centavo pendiente también bloquea", async () => {
  await prepararCopiadoFinalizado();
  const boton = () =>
    [...container.querySelectorAll<HTMLButtonElement>("button")].find(
      (b) => b.textContent === "Emitir y entregar",
    )!;
  expect(boton()).toBeDefined();
  expect(boton().disabled).toBe(true);
  await verPagos();
  await click("Pago parcial ficticio");
  expect(boton().disabled).toBe(true);
  expect(mocks.crearOrden).not.toHaveBeenCalled();
});
it("emite, registra pago y entrega en ese orden; evita doble clic", async () => {
  await prepararCopiadoFinalizado();
  await verPagos();
  await click("Pago completo ficticio");
  const boton = [
    ...container.querySelectorAll<HTMLButtonElement>("button"),
  ].find((b) => b.textContent === "Emitir y entregar")!;
  expect(boton.disabled).toBe(false);
  await act(async () => {
    boton.click();
    boton.click();
  });
  expect(mocks.push).toHaveBeenCalledExactlyOnceWith("/produccion/ordenes/orden-emitida?emitida=1");
  expect(mocks.crearOrden).toHaveBeenCalledOnce();
  expect(mocks.crearOrden).toHaveBeenCalledWith(
    expect.objectContaining({
      items: [
        expect.objectContaining({
          listoEnMostrador: true,
          total: 121,
          fechaEntrega: offsetDate(0),
        }),
      ],
    }),
  );
  expect(mocks.cobrar).toHaveBeenCalledOnce();
  expect(mocks.cobrar).toHaveBeenCalledWith(
    expect.objectContaining({
      ordenId: "orden-emitida",
      montoBruto: 121,
      idempotencyKey: "pago-ficticio",
    }),
  );
  expect(mocks.entregar).toHaveBeenCalledWith("orden-emitida", {
    itemIds: ["item-emitido"],
    exigirPagoCompleto: true,
  });
  expect(mocks.crearOrden.mock.invocationCallOrder[0]).toBeLessThan(
    mocks.cobrar.mock.invocationCallOrder[0],
  );
  expect(mocks.cobrar.mock.invocationCallOrder[0]).toBeLessThan(
    mocks.entregar.mock.invocationCallOrder[0],
  );
});
it("abre la ficha con el pago confirmado y los bytes del archivo en la cola local", async () => {
  mocks.adjunto = new File(["referencia ficticia"], "muestra.pdf");
  mocks.crearOrden.mockResolvedValueOnce({
    id: "ot-qa", numero: "OT-QA", productos: [{ id: "item-qa", cotizacionItemId: "snapshot-qa" }],
  });
  let guardar!: (ok: boolean) => void;
  const encolar = vi.spyOn(cargasEmision, "encolarAdjuntos").mockImplementationOnce(
    () => new Promise(resolve => { guardar = resolve; }),
  );
  const subir = vi.spyOn(archivosApi, "subirArchivo");
  try {
    await montar();
    await click("Canal de prueba");
    await seleccionarCliente("cliente-ficticio");
    await click("Agregar producto ficticio");
    await verPagos();
    await click("Pago parcial ficticio");
    await click("Emitir OT");
    expect(mocks.cobrar).toHaveBeenCalledOnce();
    expect(encolar.mock.calls[0][0]).toBe("taller-ficticio/persona-ficticia");
    expect(encolar.mock.calls[0][1]).toEqual([expect.objectContaining({
      ordenId: "ot-qa", itemId: "item-qa", fuente: { file: mocks.adjunto },
    })]);
    expect(mocks.push).not.toHaveBeenCalled();
    await act(async () => guardar(true));
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith("/produccion/ordenes/ot-qa?emitida=1");
    expect(subir).not.toHaveBeenCalled();
  } finally {
    encolar.mockRestore();
    subir.mockRestore();
  }
});

it("muestra el número de OT antes de que termine un cobro", async () => {
  let completar!: () => void;
  mocks.cobrar.mockImplementationOnce(() => new Promise<void>((resolve) => { completar = resolve; }));
  await prepararCopiadoFinalizado();
  await verPagos();
  await click("Pago completo ficticio");
  await click("Emitir y entregar");
  expect(container.textContent).toContain("OT-FICTICIA");
  expect(container.textContent).toContain("Confirmando cobros y entrega");
  expect(mocks.entregar).not.toHaveBeenCalled();
  await act(async () => completar());
  expect(mocks.push).toHaveBeenCalledExactlyOnceWith("/produccion/ordenes/orden-emitida?emitida=1");
});

it("si falla un pago deja la OT emitida pendiente de entrega, sin reemitir ni entregar", async () => {
  mocks.cobrar.mockRejectedValueOnce(new Error("Cobro rechazado ficticio"));
  await prepararCopiadoFinalizado();
  await verPagos();
  await click("Pago completo ficticio");
  await click("Emitir y entregar");
  expect(mocks.crearOrden).toHaveBeenCalledOnce();
  expect(mocks.entregar).not.toHaveBeenCalled();
  expect(cobrosARevisar("orden-emitida")).toBe(1);
  recordarCobrosARevisar("orden-emitida", 0);
  expect(mocks.error).toHaveBeenCalledWith(
    expect.stringContaining("No se registró la entrega"),
    expect.anything(),
  );
});
it("conserva Emitir OT en una orden mixta aunque copiado esté terminado", async () => {
  await prepararCopiadoFinalizado();
  mocks.finalizado = false;
  await click("Agregar producto ficticio");
  expect(container.textContent).toContain("Emitir OT");
  expect(container.textContent).not.toContain("Emitir y entregar");
});
it("Emitir y entregar muestra hoy sin pedir fecha y reemplaza una fecha anterior o futura", async () => {
  await prepararCopiadoFinalizado();
  const expandir = container.querySelector<HTMLButtonElement>(
    '[aria-label="Ver detalle de Copias ficticias"]',
  )!;
  await act(async () => expandir.click());
  expect(
    container.querySelector(
      '[aria-label="Entrega prevista de Copias ficticias"]',
    ),
  ).toBeNull();
  expect(container.textContent).toContain("Hoy");
  await verDatos();
  expect(
    container.querySelector('input[aria-label="Entrega prevista"]'),
  ).toBeNull();
  await verPagos();
  await click("Pago completo ficticio");
  await click("Emitir y entregar");
  expect(mocks.crearOrden).toHaveBeenCalledWith(
    expect.objectContaining({
      fechaEntrega: offsetDate(0),
      items: [expect.objectContaining({ fechaEntrega: offsetDate(0) })],
    }),
  );
});
it("emite y entrega un borrador de copiado finalizado sin exigir su fecha vieja", async () => {
  const base = getMockOrdenDetalle("mock-0184")!;
  const producto = {
    ...base.productos[0],
    id: "item-borrador",
    codigo: "SYS-IMPRESION-DOC",
    cotizacionItemId: "snapshot-ficticio",
    listoEnMostrador: true,
    fechaEntrega: "2000-01-01",
  };
  const orden = {
    ...base,
    clienteId: "cliente-ficticio",
    estado: "borrador" as const,
    canalVenta: "mostrador",
    fechaEntrega: "2000-01-01",
    productos: [producto],
  };
  mocks.editarOrden.mockResolvedValue(orden);
  mocks.cambiarEstado.mockResolvedValue({ ...orden, estado: "finalizada" });
  await montar(orden);
  await click("Editar orden");
  await verPagos();
  await click("Pago completo ficticio");
  const emitir = [
    ...container.querySelectorAll<HTMLButtonElement>("button"),
  ].find((b) => b.textContent?.trim() === "Emitir y entregar")!;
  expect(emitir.disabled, `${emitir.title} ${container.textContent}`).toBe(
    false,
  );
  await click("Emitir y entregar");
  expect(mocks.editarOrden).toHaveBeenCalledWith(
    orden.id,
    expect.objectContaining({
      expectedVersion: orden.version,
      fechaEntrega: offsetDate(0),
      items: [
        expect.objectContaining({
          id: "item-borrador",
          fechaEntrega: offsetDate(0),
        }),
      ],
    }),
  );
  expect(mocks.cambiarEstado).toHaveBeenCalledOnce();
  expect(mocks.entregar).toHaveBeenCalledWith(orden.id, {
    itemIds: ["item-borrador"],
    exigirPagoCompleto: true,
  });
});
it("con todo pagado, gestionar la OT permite emitir y entregar sin gestionar Producción", async () => {
  mocks.puedeEntregar = false;
  await prepararCopiadoFinalizado();
  await verPagos();
  await click("Pago completo ficticio");
  const boton = [
    ...container.querySelectorAll<HTMLButtonElement>("button"),
  ].find((b) => b.textContent === "Emitir y entregar")!;
  expect(boton.disabled).toBe(false);
  expect(container.textContent).not.toContain(
    "Tu rol no permite registrar la entrega",
  );
  expect(mocks.crearOrden).not.toHaveBeenCalled();
});


function borradorParaCambiarTipo() {
  const base = getMockOrdenDetalle("mock-0184")!;
  return {
    ...base,
    id: "borrador-ficticio",
    estado: "borrador" as const,
    canalVenta: "mostrador",
    fechaEntrega: "2099-01-10",
    version: "2030-01-01T00:00:00.000Z",
    productos: base.productos.map((producto, indice) => ({ ...producto, id: `item-ficticio-${indice}`, cotizacionItemId: `cotizacion-ficticia-${indice}`, fechaEntrega: "2099-01-10" })),
  };
}
function botonCambiarTipo() {
  return [...container.querySelectorAll<HTMLButtonElement>("button")]
    .find((boton) => boton.textContent?.trim() === "Cambiar a presupuesto")!;
}
it("un borrador guardado permite cambiar de tipo al entrar a editar sin modificar datos", async () => {
  mocks.cambiarTipo.mockResolvedValue({ id: "presupuesto-ficticio", tipo: "presupuesto" });
  const orden = borradorParaCambiarTipo();
  await montar(orden);
  await click("Editar orden");
  expect(container.textContent).toContain("Finalizar edición");
  expect(botonCambiarTipo().disabled).toBe(false);
  await click("Cambiar a presupuesto");
  expect(mocks.cambiarTipo).toHaveBeenCalledExactlyOnceWith(`/borradores/orden/${orden.id}/a-presupuesto`, {
    method: "POST", body: JSON.stringify({ version: orden.version }),
  });
  expect(mocks.replace).toHaveBeenCalledWith("/comercial/presupuestos/presupuesto-ficticio");
  expect(mocks.editarOrden).not.toHaveBeenCalled();
  expect(mocks.recotizar).not.toHaveBeenCalled();
  expect(avisoAlNavegar).toEqual([false]);
});
it("el cambio de tipo sigue bloqueado si el borrador tiene datos comerciales sin guardar", async () => {
  await montar(borradorParaCambiarTipo());
  await click("Editar orden");
  await verDatos();
  await click("Canal Web de prueba");
  expect(container.textContent).toContain("Guardar cambios");
  expect(botonCambiarTipo().disabled).toBe(true);
  await click("Cambiar a presupuesto");
  expect(mocks.cambiarTipo).not.toHaveBeenCalled();
  expect(mocks.replace).not.toHaveBeenCalled();
});
it("no permite convertir un borrador con un pago pendiente de registrar", async () => {
  await montar(borradorParaCambiarTipo());
  await verPagos();
  await click("Pago completo ficticio");
  expect(botonCambiarTipo().disabled).toBe(true);
  await click("Cambiar a presupuesto");
  expect(mocks.cambiarTipo).not.toHaveBeenCalled();
});
it("bloquea edición y pagos durante la conversión y los recupera si falla", async () => {
  let rechazar!: (error: Error) => void;
  mocks.cambiarTipo.mockImplementation(() => new Promise((_resolve, reject) => { rechazar = reject; }));
  await montar(borradorParaCambiarTipo());
  await click("Editar orden");
  await verPagos();
  await click("Cambiar a presupuesto");
  expect(container.textContent).toContain("Cambiando tipo de borrador…");
  expect(container.textContent).not.toContain("Pago completo ficticio");
  const botonFinalizar = [...container.querySelectorAll<HTMLButtonElement>("button")]
    .find((boton) => boton.textContent?.trim() === "Finalizar edición")!;
  expect(botonFinalizar.disabled).toBe(true);
  await act(async () => rechazar(new Error("No se pudo guardar el cambio.")));
  expect(container.textContent).toContain("Pago completo ficticio");
  expect(botonFinalizar.disabled).toBe(false);
  expect(botonCambiarTipo().disabled).toBe(false);
  expect(mocks.replace).not.toHaveBeenCalled();
  expect(mocks.editarOrden).not.toHaveBeenCalled();
  expect(mocks.error).toHaveBeenCalledWith("No se pudo guardar el cambio.");
});

it("impide emitir una OT común si los pagos cargados exceden el total vigente", async () => {
  await montar();
  await click("Canal de prueba");
  await seleccionarCliente("cliente-ficticio");
  await click("Agregar producto ficticio");
  await verPagos();
  await click("Pago completo ficticio");
  await click("Pago parcial ficticio");
  const emitir = [...container.querySelectorAll("button")].find(b => b.textContent === "Emitir OT")!;
  expect(emitir.disabled).toBe(true);
  expect(container.textContent).toContain("Los pagos superan el total");
  await verDatos();
  await abrirAviso("Los pagos superan");
  expect(container.textContent).toContain("Pago parcial ficticio");
  expect(mocks.crearOrden).not.toHaveBeenCalled();
});

it("el presupuesto nuevo no ofrece cargar cobros que no se van a registrar", async () => {
  await montar();
  await click("Presupuesto");
  expect([...container.querySelectorAll('[role="tab"]')].some(t => t.textContent?.includes("Pagos"))).toBe(false);
});

it("mantiene el aviso de pagos al abrir la OT hasta revisarlo", async () => {
  const orden = { ...getMockOrdenDetalle("mock-0184")!, id: "ot-pago-sin-confirmar" };
  recordarCobrosARevisar(orden.id, 2);
  await montar(orden, undefined, ["comercial.ordenes.ver", "administracion.cobrar"]);
  expect(container.textContent).toContain("Revisá los cobros de la emisión (2)");
  await click("Ya revisé");
  expect(cobrosARevisar(orden.id)).toBe(0);
  expect(container.textContent).not.toContain("Revisá los cobros de la emisión");
});
