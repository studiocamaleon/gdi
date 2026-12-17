// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import { contarCola, recetasDeOrden, resumirProduccion } from "@/lib/produccion-prevista";
import { condicionarPorMateriales } from "@/lib/prevision-materiales";
import { proyectarDemoraNuevos } from "@/lib/flujo-produccion";
import { ProduccionPrevistaTab } from "./produccion-prevista-tab";
import {
  estacionDePrueba,
  pasoDePrueba,
  previsionDePrueba,
  productoDePrueba,
  tallerDePrueba,
} from "./__fixtures__/produccion-prevista";
import { productoDiseno } from "./__fixtures__/orden-diseno";

afterEach(() => vi.unstubAllGlobals());

function ficha() {
  const item = productoDePrueba();
  const { plan, taller } = previsionDePrueba([item]);
  return {
    plan,
    taller,
    conEta: true,
    calculando: false,
    errorTaller: false,
    fin: "14/12/2026 10:20",
    entregas: [{ id: item.id, fecha: "2026-12-15" }],
    distribuidos: [],
    listos: [],
    onProducto: vi.fn(),
  };
}

it("comparte el grafo y suma sólo los pasos operativos aunque corran en paralelo", () => {
  const { plan } = ficha();
  expect(plan.productos[0].columnas.map((c) => c.length)).toEqual([1, 2, 1]);
  expect(plan.productos[0].eta?.finEstimado?.toISOString()).toBe("2026-12-14T13:20:00.000Z");
  expect(plan.minutos).toBe(110);
  expect(plan.cargas[0]).toMatchObject({ nombre: "Impresión digital", minutos: 45 });
  const html = renderToStaticMarkup(<ProduccionPrevistaTab {...ficha()} />);
  expect(html).toContain("2 en paralelo");
  expect(html).toContain("Prensa digital");
  expect(html).toContain("Opcional activado");
  expect(html).toContain("Alineación · Pegado");
  expect(html).not.toContain("Opcional omitido");
  expect(html).not.toContain("tarifaHora");
});

it("explica el trabajo autónomo, la atención y los extras sin duplicar la carga", () => {
  const item = productoDePrueba();
  const taller = tallerDePrueba();
  taller.estaciones[0].maquinas[0].operacionMaquina = "autonoma";
  Object.assign(item.cotizacion.pasos![1], {
    esOpcional: true,
    nivelAplicado: { nombre: "Alta definición" },
    tiempo: {
      totalMin: 45,
      maquinaId: "prensa",
      setupMin: 5,
      runMin: 35,
      cleanupMin: 2,
      tiempoFijoMin: 0,
      extraMin: 3,
      tiemposExtra: [{ etiqueta: "Traslado", minutos: 3, dotacionOperarios: 1 }],
      operacionMaquina: "autonoma",
      dotacionOperarios: 1,
    },
  });
  const { plan } = previsionDePrueba([item], taller);
  const paso = plan.productos[0].pasos[1];
  expect(paso.horario?.fases).toMatchObject({ maquina: 35, operario: 10, personaMin: 10 });
  expect(paso.detalle.opcional).toBe(true);
  expect(plan.minutos).toBe(110);
  const html = renderToStaticMarkup(<ProduccionPrevistaTab {...ficha()} plan={plan} taller={taller} />);
  expect(html).toContain("Alta definición");
  expect(html).toContain("Máquina autónoma");
  expect(html).toContain("Traslado");
  expect(html).toContain("Limpieza");
});

it("respeta la estación manual y separa una mediana de un tiempo real o faltante", () => {
  const item = productoDiseno("manual", "Pieza manual", 1, 20);
  const taller = tallerDePrueba();
  const otra = estacionDePrueba("manual", "Terminación especial");
  taller.estaciones.push(otra);
  taller.medianas.set("corte", 25);
  item.cotizacion.pasos = [pasoDePrueba("corte", "Corte manual", null)];
  Object.assign(item.cotizacion.pasos[0], { estacionManualId: "manual" });
  const r = previsionDePrueba([item], taller);
  expect(r.horarios.get(item.id)?.get(0)?.estacionKey).toBe("manual");
  expect(r.plan.cargas[0]).toMatchObject({ id: "manual", minutos: 25, historicos: 1 });
  taller.medianas.clear();
  expect(previsionDePrueba([item], taller).plan.sinTiempo).toBe(1);
  item.cotizacion.pasos = [pasoDePrueba("corte", "Corte de prueba", 0)];
  expect(previsionDePrueba([item], taller).plan.sinTiempo).toBe(0);
});

it("muestra las operaciones aunque falten materiales o no esté habilitado el cálculo de agenda", () => {
  const recetas = recetasDeOrden([productoDePrueba()]);
  const taller = tallerDePrueba();
  const r = proyectarDemoraNuevos({
    ...taller,
    nuevos: [condicionarPorMateriales(recetas[0].receta, null)],
  });
  const plan = resumirProduccion(recetas, taller, r.horarios, r.resultado, false);
  expect(plan.productos[0].motivo).toMatch(/materiales/);
  expect(plan.minutos).toBe(110);
  expect(plan.cargas.every((c) => !c.hasta)).toBe(true);
  const sinAgenda = resumirProduccion(recetas, null, null, null, false);
  expect(sinAgenda.avisos).toEqual([]);
  expect(sinAgenda.productos[0].pasos[1].horario).toBeUndefined();
});

it("no suma los plazos del proveedor, el material, los pasos de costo ni el mostrador a la carga", () => {
  const item = productoDiseno("lona", "Lona", 1, 100);
  Object.assign(item.cotizacion, {
    pasos: [
      { ...pasoDePrueba("tinta", "Tinta", 15), soloCosto: true },
      { ...pasoDePrueba("corte", "Paso inactivo", 100), activado: false },
      { ...pasoDePrueba("material", "Lona", 0), materialSinImpresion: true },
      { ...pasoDePrueba("tercero", "Costura", 400), tercerizado: true, plazoProveedorDias: 2 },
      pasoDePrueba("armado", "Terminación", 20),
    ],
  });
  const { plan } = previsionDePrueba([item, { ...productoDePrueba(), listoEnMostrador: true }]);
  expect(plan).toMatchObject({ minutos: 20, operativos: 1, externos: 1 });
  expect(plan.productos).toHaveLength(1);
  expect(plan.cargas).toHaveLength(1);
  expect(plan.productos[0].pasos.find((p) => p.externo)?.plazo).toBe(2);
});

it("distingue una máquina faltante y una estación ambigua sin deducirlas del centro de costo", () => {
  const item = productoDiseno("incompleto", "Pieza", 1, 100);
  Object.assign(item.cotizacion, {
    pasos: [
      { ...pasoDePrueba("imprimir", "Impresión", 20), requiereMaquina: true },
      pasoDePrueba("corte", "Corte", 30),
    ],
  });
  const taller = tallerDePrueba();
  taller.estaciones.push({ ...estacionDePrueba("corte2", "Segunda"), familias: ["corte"] });
  const { plan } = previsionDePrueba([item], taller);
  expect(plan.avisos).toEqual(["1 paso requiere máquina", "1 paso sin estación definida"]);
  expect(plan.cargas).toHaveLength(1);
  expect(plan.cargas[0].id).toBe("");
});

it("la cola no expone otras órdenes y el horario de un paso refleja la espera real", () => {
  const taller = tallerDePrueba();
  taller.enCola = [
    {
      id: "ajeno",
      ordenNumero: "OT-OTRA",
      nombre: "Nombre ajeno",
      pasos: [
        {
          id: "otro",
          indice: 0,
          estado: "pendiente",
          familiaCodigo: "diseno",
          duracionEstimadaMin: 35,
        },
        { id: "fin", indice: 1, estado: "hecho", familiaCodigo: "corte", duracionEstimadaMin: 50 },
      ],
    },
  ] as unknown as typeof taller.enCola;
  const { plan, horarios } = previsionDePrueba([productoDePrueba()], taller);
  expect(horarios.has("ajeno")).toBe(false);
  expect(contarCola(taller)).toEqual(new Map([["diseno", 1]]));
  expect(plan.mayorEspera).toMatchObject({ nombre: "Diseño", espera: 35 });
  expect(plan.productos[0].eta?.finEstimado?.toISOString()).toBe("2026-12-14T13:55:00.000Z");
  const html = renderToStaticMarkup(
    <ProduccionPrevistaTab {...ficha()} taller={taller} plan={plan} fin="14/12/2026 10:55" />,
  );
  expect(html).not.toContain("Nombre ajeno");
  expect(html).not.toContain("OT-OTRA");
});

it("avisa si se termina tarde y evita atribuir al primer lote el fin del producto completo", () => {
  const props = ficha();
  const entregas = [{ id: "cartel", fecha: "2026-12-11", plazo: "tarde" as const }];
  const vista = (distribuidos: string[]) => renderToStaticMarkup(
    <ProduccionPrevistaTab {...props} entregas={entregas} distribuidos={distribuidos} />,
  );
  expect(vista([])).toContain("después de la entrega elegida");
  const porLotes = vista(["cartel"]);
  expect(porLotes).toContain("las fechas de cada lote");
  expect(porLotes).not.toContain("después de la entrega elegida");
});

it("sólo incluye nombres de personal con el permiso correspondiente", () => {
  const item = productoDiseno("m", "Montaje", 1, 50);
  item.cotizacion.pasos = [pasoDePrueba("armado", "Armado", 30)];
  item.asignacionesPersonal = [{ nodoClave: "ruta:armado", empleadoIds: ["persona"] }];
  const taller = tallerDePrueba();
  const estacion = taller.estaciones.find((e) => e.id === "armado")!;
  estacion.planificacionPorEmpleados = true;
  estacion.empleados = [
    {
      id: "persona",
      nombreCompleto: "Operador de prueba",
      sector: "Taller",
      calendario: estacion.calendario,
    },
  ];
  const oculto = previsionDePrueba([item], taller).plan.productos[0].pasos[0];
  expect(oculto.personas).toEqual([]);
  expect(oculto.horario?.empleadoIds).toEqual([]);
  expect(oculto.manual).toBe(false);
  const paso = previsionDePrueba([item], taller, true).plan.productos[0].pasos[0];
  expect(paso.personas).toEqual(["Operador de prueba"]);
  expect(paso.manual).toBe(true);
});

it("alterna ruta y lista y permite ir al producto sin guardar ni emitir", async () => {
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
  const div = document.createElement("div");
  document.body.append(div);
  const root = createRoot(div);
  try {
    const props = ficha();
    await act(async () => root.render(<ProduccionPrevistaTab {...props} />));
    const buscar = (t: string) =>
      [...div.querySelectorAll<HTMLElement>("button,label,[role=radio]")].find(
        (b) => b.textContent?.trim() === t,
      )!;
    expect(div.querySelector('[aria-label="Momento siguiente"]')).toBeTruthy();
    await act(async () => buscar("Lista").click());
    expect(div.querySelector('[aria-label="Momento siguiente"]')).toBeNull();
    await act(async () => buscar("Ver producto").click());
    expect(props.onProducto).toHaveBeenCalledWith("cartel");
  } finally {
    await act(async () => root.unmount());
    div.remove();
  }
});
