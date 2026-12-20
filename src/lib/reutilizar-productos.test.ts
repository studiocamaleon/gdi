import { expect, it } from "vitest";
import { productoDiseno } from "@/components/comercial/__fixtures__/orden-diseno";
import {
  actualizarMedidas,
  cantidadBase,
  contextoParaCantidad,
  copiarCarga,
  copiarConfiguracion,
  pedidoParaCopias,
  repetirMedida,
  seleccionRelacionada,
  trabajoReutilizable,
} from "./reutilizar-productos";
import { metaCentroCopiado } from "./centro-copiado-api";
import type { TrabajoMedidaInput } from "./trabajos-medida-api";

const ejemplo = () => productoDiseno("origen", "Carteles", 3, 500);
const piezas = [
  { anchoMm: 1000, altoMm: 500, cantidad: 1 },
  { anchoMm: 500, altoMm: 500, cantidad: 2 },
];
it("independiza la copia sin trasladar referencias del cliente o del taller", () => {
  const origen = {
    ...ejemplo(),
    jobContext: {
      tipoCambioId: "viejo",
      notasProduccion: "nota",
      briefDiseno: { archivos: [] },
      opcionalesActivados: { corte: true },
    },
    grupoComercial: "Primera",
    cotizacionItemId: "precio",
    archivosOrigenItemIds: ["original"],
    archivosPendientes: [],
    listoEnMostrador: true,
    asignacionesPersonal: [],
    descuentoInput: { tipo: "MONTO" as const, valor: 10, cuponId: "promo" },
  };
  const copia = copiarConfiguracion(origen, "2099-01-01", false);
  expect(copia.id).not.toBe(origen.id);
  expect(copia.grupoComercial).toBeNull();
  expect(copia.fechaEntrega).toBe("2099-01-01");
  for (const key of [
    "cotizacionItemId",
    "archivosOrigenItemIds",
    "archivosPendientes",
    "listoEnMostrador",
    "asignacionesPersonal",
    "descuentoInput",
  ])
    expect(copia).not.toHaveProperty(key);
  expect(copia.jobContext).toEqual({ opcionalesActivados: { corte: true } });
  expect(copia.jobContext?.opcionalesActivados).not.toBe(origen.jobContext.opcionalesActivados);
  expect(copiarConfiguracion(origen, "", true).grupoComercial).toBe("Primera");
});
it("compara medidas en proporción, actualiza el eje de la matriz y el detalle visible", () => {
  const item = {
    ...ejemplo(),
    jobContext: {
      cantidad: 3,
      medidaModo: "personalizada",
      piezas,
      tercerizado_1: { cantidad: "3", color: "sí" },
    },
  };
  item.atributosSchema = [{ key: "spec_0", label: "Medidas", tipo: "text", visible: true, orden: 1 }];
  const ctx = contextoParaCantidad(item, 6);
  expect(ctx).toMatchObject({
    cantidad: 6,
    piezaAreaTotalM2: 2,
    piezaPerimetroTotalM: 14,
    tercerizado_1: { cantidad: "6", color: "sí" },
  });
  expect(actualizarMedidas(item, ctx).spec_0).toContain("4 u. × 50 x 50 cm");
  expect(() => contextoParaCantidad(item, 4)).toThrow("fraccionadas");
  expect(item.jobContext.piezas[0].cantidad).toBe(1);
});
it("conserva contornos vectoriales y calcula placas sin multiplicar la cantidad de trabajos", () => {
  const item = {
    ...ejemplo(),
    jobContext: {
      cantidad: 3,
      modoCotizacionVectorial: "svg",
      disenoVectorialFuente: { anchoFinalMm: 100 },
      piezas: [{ anchoMm: 100, altoMm: 100, cantidad: 3, perimetroMm: 314 }],
      piezaAreaTotalM2: 0.023,
      piezaPerimetroTotalM: 0.942,
    },
  };
  expect(contextoParaCantidad(item, 6)).toMatchObject({
    cantidad: 6,
    piezas: [{ perimetroMm: 314, cantidad: 6 }],
    piezaAreaTotalM2: expect.closeTo(0.046, 12),
    piezaPerimetroTotalM: expect.closeTo(1.884, 12),
  });
  const placas = {
    ...ejemplo(),
    jobContext: {
      cantidad: 1,
      modoCotizacionVectorial: "placas",
      placasVectorialesManuales: 3,
      metrosCortePorPlacaVectorial: 5,
    },
  };
  expect(cantidadBase(placas)).toBe(3);
  expect(contextoParaCantidad(placas, 6)).toMatchObject({
    cantidad: 1,
    placasVectorialesManuales: 6,
    piezaPerimetroTotalM: 30,
  });
});

it("en metros lineales directos cambia el largo y conserva un solo trabajo", () => {
  const item = {
    ...ejemplo(),
    jobContext: {
      modoCotizacionLineal: "directo",
      metrosLineales: 1.5,
      cantidad: 1,
      piezas: [piezas[0]],
    },
  };
  expect(cantidadBase(item)).toBe(1.5);
  expect(contextoParaCantidad(item, 2.25)).toMatchObject({
    cantidad: 1,
    cantidadComercial: 2.25,
    metrosLineales: 2.25,
    piezaAreaTotalM2: 2.25,
    largoMaterialMm: 2250,
    piezas: [{ altoMm: 2250, cantidad: 1 }],
  });
});
it("repite un manual por m² sin heredar el acuerdo ni cambiar la referencia original", () => {
  const original: TrabajoMedidaInput = {
    nombre: "Cartel",
    descripcion: "Modelo",
    cantidad: 1,
    unidad: "m2",
    precio: 500,
    basePrecio: "TOTAL",
    tipoPrecio: "FINAL",
    categoriaFiscal: "general",
    formato: { piezas, margenMm: 0, separacionMm: 0, rotar: true },
    costos: { materiales: 100, otros: [{ nombre: "Entrega", costo: 10 }] },
    produccion: true,
    operaciones: [{ clave: "uno", nombre: "Armado", familiaCodigo: "manual", horas: 2 }],
    clienteId: "anterior",
    tipoCambioId: "anterior",
    periodo: "2099-01",
    descuento: { tipo: "MONTO", valor: 25 },
    cotizacionId: "fuente",
    huellaCalculo: "anterior",
    anteriorItemId: "viejo",
  };
  const limpio = trabajoReutilizable(original);
  for (const key of [
    "tipoCambioId",
    "clienteId",
    "periodo",
    "descuento",
    "cotizacionId",
    "anteriorItemId",
    "huellaCalculo",
  ])
    expect(limpio).not.toHaveProperty(key);
  expect(repetirMedida(original, 6)).toMatchObject({
    cantidad: 2,
    precio: 1000,
    costos: { materiales: 200, otros: [{ costo: 20 }] },
    operaciones: [{ horas: 4 }],
  });
  expect(repetirMedida({ ...original, basePrecio: "UNITARIO" }, 6).precio).toBe(500);
  expect(original.operaciones[0].horas).toBe(2);
});
it("separa las cargas, conserva tomos y manda las demás impresiones al tarifario sin duplicar la elegida", () => {
  const a = {
    ...ejemplo(),
    jobContext: {
      _centroCopiado: {
        grupoCargaId: "grupo",
        grupoTomoId: "tomo",
        esTomo: true,
        juegos: 2,
        segmentos: [{ paginas: 4, archivoNombre: "anterior.pdf" }],
      },
    },
  };
  const b = {
    ...a,
    id: "otro",
    jobContext: { _centroCopiado: { grupoCargaId: "grupo", copias: 3, paginas: 2 } },
  };
  const todos = [a, b, { ...ejemplo(), id: "tercero" }];
  expect(seleccionRelacionada(todos, a)).toEqual([a, b]);
  const [c, d] = copiarCarga([a, b], "2099-01-01", false);
  const meta = metaCentroCopiado(c.jobContext)!;
  expect(meta.grupoTomoId).not.toBe("tomo");
  expect(meta.grupoCargaId).not.toBe("grupo");
  expect(meta.grupoCargaId).toBe(metaCentroCopiado(d.jobContext)!.grupoCargaId);
  expect(meta.segmentos?.[0].archivoNombre).toBeUndefined();
  const req = pedidoParaCopias(a, todos, 6);
  expect(req.grupos?.[0].juegos).toBe(6);
  expect(req.documentos[0].copias).toBe(6);
  expect(req.cargasPedido).toHaveLength(1);
  expect(req.cargasPedido[0].documentos[0].copias).toBe(3);
  expect(a.jobContext._centroCopiado.juegos).toBe(2);
});
