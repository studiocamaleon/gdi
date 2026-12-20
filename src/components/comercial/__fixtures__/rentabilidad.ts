import { productoDiseno } from "./orden-diseno";

export function productoRentabilidad(id = "demo", neto = 1000, costo = 650, cantidad = 1) {
  const item = productoDiseno(id, "Tarjetas de prueba", cantidad, neto);
  item.motorCodigo = "digital";
  item.jobContext = { cantidad };
  item.cotizacion.costos = {
    materialesTotal: costo,
    tiempoTotal: 0,
    cargosDirectosTotal: 0,
    total: costo,
    unitario: costo / cantidad,
  };
  item.cotizacion.desglosePrecio = {
    precioConfig: { metodoCalculo: "LISTA", detalle: {} },
    impuestos: [
      {
        catalogoId: "iva",
        codigo: "iva",
        nombre: "IVA",
        porcentaje: 21,
        orden: 1,
        baseCalculo: "NETO",
        traslado: "POR_FUERA",
      },
    ],
    comisiones: [],
    precioEspecialCliente: null,
    precioBase: neto / cantidad,
    totalComisiones: 0,
    totalImpuestos: (neto * 0.21) / cantidad,
    margenEfectivoPct: neto ? ((neto - costo) / neto) * 100 : 0,
    precioBrutoUnitario: (neto * 1.21) / cantidad,
    precioBrutoTotal: neto * 1.21,
    precioNetoUnitario: neto / cantidad,
    precioNetoTotal: neto,
    descuento: {
      aplicado: false,
      montoTotal: 0,
      montoUnitario: 0,
      netoListaTotal: neto,
      netoListaUnitario: neto / cantidad,
    },
  };
  return item;
}
