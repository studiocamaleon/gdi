import { acomodarRectangulos } from "../../../../apps/api/src/trabajos-medida/acomodo-rectangular";
import { productoDiseno } from "./orden-diseno";
import { proyectarMaterialesCotizados, type PrevisionMateriales } from "@/lib/prevision-materiales";
import type { FuenteMaterial } from "@/lib/aprovechamiento-orden";
import type { PropuestaItem } from "@/lib/propuestas";

export function ejemploMateriales() {
  const items = ["Señal de acceso", "Cartel de recepción"].map((nombre, i) => {
    const item = productoDiseno("panel-" + i, nombre, 1, 100);
    const n = acomodarRectangulos([{ anchoMm: 450, altoMm: 900, cantidad: 1 }], {
      anchoMm: 1000,
      altoMm: 1000,
      allowRotation: false,
      margins: { leftMm: 10, rightMm: 10, topMm: 10, bottomMm: 10 },
      spacing: { horizontalMm: 5, verticalMm: 5 },
    })!;
    const soporte = { materialVarianteId: "placa", nombre: "PVC blanco · 3 mm" };
    Object.assign(item.cotizacion, {
      pasos: [
        {
          activado: true,
          nombreVisible: "Impresión directa",
          familiaCodigo: "impresion_por_area",
          rutaPasoId: "paso",
          nestingResult: { ...n, sustrato: soporte, maquina: { id: "mesa", nombre: "Mesa plana" } },
          materiales: [
            {
              tipoLineaCosto: "MATERIAL",
              materialVarianteId: "placa",
              materialDisplayName: soporte.nombre,
              cantidad: 1,
              unidad: "hoja",
              contextoUnidadesSnapshot: { unidadStock: "placa" },
            },
          ],
        },
      ],
    });
    return item;
  });
  const materiales = proyectarMaterialesCotizados(items);
  const fuentes = (item: PropuestaItem) =>
    item.cotizacion.pasos.map((paso, i) => ({
      key: String(i),
      label: "Impresión",
      paso,
    })) as FuenteMaterial[];
  const stock: PrevisionMateriales = {
    estado: "requiere_compra",
    fechaPedidoSupuesto: "2026-12-14",
    disponibleDesde: "2026-12-16",
    zona: "America/Argentina/Rio_Gallegos",
    calculadoEl: "2026-12-14T14:00:00Z",
    modoReserva: "AL_EMITIR",
    pendientes: 0,
    materiales: [
      {
        varianteId: "placa",
        nombre: "PVC blanco · 3 mm",
        unidad: "placa",
        necesario: 2,
        libre: 1,
        reservado: 4,
        faltante: 1,
        disponibleDesde: "2026-12-16",
        revisar: false,
        motivo: null,
        fuentes: [
          {
            tipo: "compra_estimada",
            cantidad: 1,
            fecha: "2026-12-16",
            proveedor: "Distribuidora de prueba",
            compraNumero: 23,
          },
        ],
      },
    ],
  };
  return {
    items,
    materiales,
    fuentes,
    stock,
    conStock: true,
    entregas: [
      { id: items[0].id, fecha: "2026-12-16" },
      { id: items[1].id, fecha: "2026-12-19" },
    ],
  };
}
