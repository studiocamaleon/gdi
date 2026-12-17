import { describe, expect, it } from "vitest";
import { productoRentabilidad } from "@/components/comercial/__fixtures__/rentabilidad";
import { ejemploMateriales } from "@/components/comercial/__fixtures__/materiales-previstos";
import { analizarRentabilidad, prepararSimulador } from "./rentabilidad-orden";
import { consolidarCostosOrden } from "./costos-orden";
import { vistasMateriales } from "./aprovechamiento-orden";
import { economiaAprovechamiento } from "./economia-aprovechamiento";
import type { PropuestaCargoDirecto } from "./propuestas";
import { revisarOrden, revisarTrabajos } from "@/components/comercial/revision-orden";

const dec = { moneda: 2, precio: 2 };
function simular(items = [productoRentabilidad()], objetivo = 25, precision = dec) {
  const datos = analizarRentabilidad(items, consolidarCostosOrden(items, []), objetivo);
  const modelo = prepararSimulador(datos, items, false, precision);
  if (!modelo.simular) throw new Error(modelo.error);
  return modelo;
}
describe("Rentabilidad y descuento en una orden", () => {
  it("busca el límite en ambas escalas y mantiene intacta la orden hasta aplicar", () => {
    const item = productoRentabilidad();
    const antes = structuredClone(item);
    const m = simular([item]);
    expect(m.actual.porcentaje).toBe(35);
    expect(m.limite("MONTO")).toBe(133.33);
    expect(m.limite("PORCENTAJE")).toBe(13.33);
    expect(m.simular({ tipo: "PORCENTAJE", valor: 10 })).toMatchObject({
      neto: 900,
      bruto: 1089,
      margen: 250,
    });
    expect(m.simular({ tipo: "MONTO", valor: 133.34 })!.porcentaje).toBeLessThan(25);
    expect(m.simular({ tipo: "PORCENTAJE", valor: 100 })).toMatchObject({
      neto: 0,
      margen: -650,
      porcentaje: null,
    });
    expect(m.simular({ tipo: "MONTO", valor: 1001 })).toBeNull();
    expect(item).toEqual(antes);
  });
  it("respeta un objetivo cero y detecta un objetivo inalcanzable", () => {
    expect(simular(undefined, 0).limite("MONTO")).toBe(350);
    expect(simular(undefined, 40).limite("PORCENTAJE")).toBeNull();
  });
  it("reemplaza el descuento existente y deja intactos los traslados sin margen", () => {
    const i = productoRentabilidad("descuento", 900);
    Object.assign(i.cotizacion.desglosePrecio!, {
      trasladoSinMargenUnitario: 100,
      descuento: {
        aplicado: true,
        montoTotal: 100,
        montoUnitario: 100,
        netoListaTotal: 1000,
        netoListaUnitario: 1000,
      },
    });
    const m = simular([i]);
    expect(m.simular({ tipo: "PORCENTAJE", valor: 10 })!.neto).toBe(910);
    expect(m.simular({ tipo: "MONTO", valor: 1000 })!.neto).toBe(100);
  });
  it.each([true, false])("recalcula las cargas sobre neto y bruto en venta manual %s", (manual) => {
    const i = productoRentabilidad();
    if (manual)
      i.jobContext = {
        trabajoMedida: { tipoPrecio: "FINAL", cantidad: 2, precio: 605, basePrecio: "UNITARIO" },
      };
    const d = i.cotizacion.desglosePrecio!;
    d.impuestos.push({ ...d.impuestos[0], codigo: "interno", traslado: "POR_DENTRO", porcentaje: 2 });
    d.comisiones = [
      { ...d.impuestos[0], codigo: "pasarela", baseCalculo: "BRUTO_COBRADO", porcentaje: 5 },
    ];
    d.precioBase = 919.5;
    d.totalComisiones = 60.5;
    const m = simular([i]);
    expect(m.simular({ tipo: "PORCENTAJE", valor: 10 })).toMatchObject({
      neto: 900,
      bruto: 1089,
      comisiones: 54.45,
    });
    expect(m.simular({ tipo: "PORCENTAJE", valor: 10 })!.internos).toBeCloseTo(18);
    expect(m.simular({ tipo: "MONTO", valor: 100 })!.margen).toBeCloseTo(177.55);
  });
  it("preserva cantidades comerciales, redondeo unitario y montos pactados", () => {
    const a = productoRentabilidad("catalogo", 300, 120, 3);
    a.cantidad = 120;
    const b = productoRentabilidad("manual", 300, 150, 3);
    b.jobContext = {
      trabajoMedida: { tipoPrecio: "NETO", basePrecio: "TOTAL", precio: 300, cantidad: 3 },
    };
    expect(simular([a]).simular({ tipo: "MONTO", valor: 1 })!.neto).toBe(299.01);
    expect(simular([b]).simular({ tipo: "MONTO", valor: 1 })!.neto).toBe(299);
    expect(
      simular([a, b], 25, { precio: 0, moneda: 2 }).simular({ tipo: "MONTO", valor: 2 })!.neto,
    ).toBe(599);
  });
  it("resta el cargo neto una vez, aun al modificar una sola línea", () => {
    const a = productoRentabilidad("a");
    const items = [a, productoRentabilidad("b", 200, 190)];
    const t = consolidarCostosOrden(items, [{ montoNeto: 100 } as PropuestaCargoDirecto]);
    const r = analizarRentabilidad(items, t, 25);
    expect(r.brutoProductos).toBe(360);
    expect(r.equilibrio).toBe(940);
    expect(r.ventaObjetivo).toBeCloseTo(940 / 0.75);
    expect(r.ajustados.map((l) => l.itemId)).toEqual(["b"]);
    const m = prepararSimulador(r, [a], true, dec);
    expect(m.simular?.({ tipo: "MONTO", valor: 100 })).toMatchObject({ neto: 1100, margen: 160 });
  });
  it("no da límites con un canje, Copiado, costos parciales o una cotización antigua", () => {
    const i = productoRentabilidad();
    const t = consolidarCostosOrden([i], []);
    const modelo = (canje = false) =>
      prepararSimulador(analizarRentabilidad([i], t, 25, canje), [i], false, dec);
    expect(modelo(true).error).toMatch(/canje/);
    i.jobContext = { _centroCopiado: {} };
    expect(modelo().error).toMatch(/Copiado/);
    i.jobContext = { trabajoMedida: { produccion: true, operaciones: [{ horas: null }] } };
    expect(modelo().error).toMatch(/horas/);
    i.jobContext = {};
    delete i.cotizacion.desglosePrecio;
    expect(modelo().error).toMatch(/cotizar/);
  });
  it("señala el material sin precio sólo en pasos activos con consumo", () => {
    const { items } = ejemploMateriales();
    items[1].cotizacion.pasos[0].activado = false;
    const r = analizarRentabilidad(items, consolidarCostosOrden(items, []), 25);
    expect(r.faltantes).toEqual(["PVC blanco · 3 mm"]);
    expect(r.lineas.map((l) => l.estado)).toEqual(["incompleto", "objetivo"]);
    expect(r.equilibrio).toBeNull();
    expect(prepararSimulador(r, items, false, dec).simular).toBeUndefined();
  });
  it("avisa pérdidas y oportunidades sólo al rol habilitado, sin bloquear", () => {
    const items = [productoRentabilidad("a", 500, 700)];
    const rentabilidad = analizarRentabilidad(items, consolidarCostosOrden(items, []), 25);
    const avisos = (verMargenes: boolean) =>
      revisarOrden({
        items,
        rentabilidad,
        hayAhorro: true,
        verMargenes,
        trabajos: revisarTrabajos(items),
        cliente: true,
        canal: true,
        despachoIncompleto: false,
        mostrarPagos: false,
        mostrarMateriales: true,
        stock: null,
        errorStock: null,
        faltantes: 0,
      }).filter((a) => a.tab === "costos");
    expect(avisos(true).map((a) => a.texto)).toEqual([
      "La orden da pérdida",
      "1 producto por debajo del margen objetivo",
      "Posible ahorro al producir juntos",
    ]);
    expect(avisos(true).some((a) => a.nivel === "error")).toBe(false);
    expect(avisos(false)).toEqual([]);
  });
});

describe("Costo del aprovechamiento", () => {
  function preparar() {
    const { items, fuentes, materiales } = ejemploMateriales();
    for (const i of items)
      Object.assign(i.cotizacion.pasos[0].materiales![0], {
        precioUnitario: 100,
        costoTotal: 110,
        mermaAdicional: { porcentaje: 10 },
      });
    const vistas = vistasMateriales(items, fuentes, materiales);
    return {
      vistas,
      calcular: (ids: string[] = []) =>
        economiaAprovechamiento(vistas, (p) => p.widthMm * p.heightMm, 2, new Set(ids)),
    };
  }
  it("distingue área vacía y merma, y muestra sólo el ahorro revalidado", () => {
    const { calcular } = preparar();
    const r = calcular();
    expect(r.soportes[0].util).toBeCloseTo(40.5);
    expect(r.soportes[0].sinOcupar).toBeCloseTo(59.5);
    expect(r.soportes[0].merma).toBeCloseTo(10);
    expect(r.ahorro).toBe(110);
    expect(r.oportunidades[0]).toMatchObject({ separado: 220, combinado: 110 });
  });
  it("un precio por m² exacto no cobra huecos ni promete ahorrar una placa", () => {
    const { vistas, calcular } = preparar();
    for (const v of vistas) {
      Object.assign(v.material!, {
        unidad: "m2",
        costoTotal: 44.55,
        detalleCosteoNesting: {
          strategy: "m2-exact",
          totalCost: 40.5,
          unitPrice: 100,
          pricePerM2: 100,
        },
      });
    }
    const r = calcular();
    expect(r.ahorro).toBe(0);
    expect(r.soportes[0]).toMatchObject({ util: 40.5, sinOcupar: 0 });
    expect(r.soportes[0].merma).toBeCloseTo(4.05);
  });
  it("no publica ahorro con entregas parciales, costos incompatibles o asignación previa", () => {
    const { vistas, calcular } = preparar();
    expect(calcular([vistas[0].item.id]).ahorro).toBe(0);
    vistas[0].material!.precioUnitario = 95;
    expect(calcular().ahorro).toBe(0);
    vistas[0].material!.asignacionNestingCompuesto = {};
    expect(calcular().soportes).toHaveLength(1);
  });
});
