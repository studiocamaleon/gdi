import type { NestingViewerInput as Acomodo } from "./productos-servicios-api";
import type { PropuestaItem } from "./propuestas";
import type { MaterialesCotizados } from "./prevision-materiales";
import type { SoporteRectangular } from "../../apps/api/src/trabajos-medida/acomodo-rectangular";
import { MAX_PIEZAS_ACOMODO, type PiezaMedida } from "../../apps/api/src/trabajos-medida/piezas-medida";

export type CostoSoporte = {
  materialVarianteId?: string | null;
  tipoLineaCosto?: string;
  estrategiaCosto?: string;
  precioUnitario?: number;
  costoTotal?: number;
  unidad?: string;
  cantidad?: number;
  mermaAdicional?: { porcentaje: number };
  detalleCosteoNesting?: { strategy: string; totalCost: number; unitPrice: number; pricePerM2: number } | null;
  asignacionNestingCompuesto?: unknown;
};

export type FuenteMaterial = {
  key: string;
  label: string;
  paso: {
    rutaPasoId?: string;
    nombreVisible?: string | null;
    familiaCodigo: string;
    activado?: boolean;
    estacionManualId?: string | null;
    recursoManual?: { maquinaId?: string | null; centroCostoId?: string | null };
    tiempo?: { maquinaId?: string | null; centroCostoId?: string | null } | null;
    nestingResult: Acomodo;
    materiales?: CostoSoporte[];
  };
};

export function productoDeOrigen(origen: string, items: PropuestaItem[]) {
  return items.find((item) => item.id === origen || origen.startsWith(item.id + "/componente/"));
}

/** Una imposición de una sola medida representa un pliego patrón, incluso si
 * se compran varios. No proyectar una última hoja llena sin tener sus piezas. */
export function balanceAcomodo(n: Acomodo, areaPieza: (p: Acomodo["placements"][number]) => number) {
  const patron = n.algorithm === "grid-2d-single" || Boolean(n.outputsCanonicos?.plan_imposicion);
  const total = n.substrates.reduce(
    (a, s) => a + s.widthMm * (s.kind === "roll" ? s.lengthMm : s.heightMm * (patron ? 1 : s.count)),
    0,
  );
  const ocupado = n.placements.reduce((a, p) => {
    const soporte = n.substrates[p.substrateIndex ?? 0];
    return a + areaPieza(p) * (soporte?.kind === "sheet" && !patron ? soporte.count : 1);
  }, 0);
  if (!(total > 0 && ocupado > 0 && ocupado <= total + 0.01)) return null;
  return {
    patron,
    superficie: total / 1e6,
    util: ocupado / 1e6,
    libre: Math.max(0, total - ocupado) / 1e6,
    porcentaje: (100 * ocupado) / total,
  };
}

export type VistaMaterial = {
  id: string;
  item: PropuestaItem;
  varianteId?: string;
  nombre: string;
  paso: string;
  rutaPasoId?: string;
  familia: string;
  recurso: { estacion?: string | null; maquina?: string | null; centro?: string | null };
  material?: CostoSoporte;
  copias: number;
  n: Acomodo;
};
export function vistasMateriales(
  items: PropuestaItem[],
  fuentes: (i: PropuestaItem) => FuenteMaterial[],
  proyeccion: MaterialesCotizados,
) {
  const nombres = new Map(proyeccion.necesidades.map((n) => [n.varianteId, n.nombre]));
  return items.flatMap((item) =>
    fuentes(item).flatMap(({ key, paso, label }): VistaMaterial[] => {
      const n = paso.nestingResult;
      if (paso.activado === false || !n?.placements?.length || !n.substrates?.length) return [];
      const candidatos =
        paso.materiales?.filter((m) => m.detalleCosteoNesting || m.tipoLineaCosto === "MATERIAL") ?? [];
      const varianteId =
        n.sustrato?.materialVarianteId ||
        (candidatos.length === 1 ? candidatos[0].materialVarianteId : undefined) ||
        undefined;
      const copias = Number(item.jobContext?.tipoCopia);
      const soportes = candidatos.filter(m=>varianteId && m.materialVarianteId===varianteId);
      const recurso = {
        estacion: paso.estacionManualId,
        maquina: paso.tiempo?.maquinaId ?? paso.recursoManual?.maquinaId,
        centro: paso.tiempo?.centroCostoId ?? paso.recursoManual?.centroCostoId,
      };
      return [
        {
          id: item.id + "/" + key,
          item,
          varianteId,
          material: soportes.length === 1 ? soportes[0] : undefined,
          recurso,
          nombre: (varianteId && nombres.get(varianteId)) || n.sustrato?.nombre || label,
          paso: paso.nombreVisible || label,
          rutaPasoId: paso.rutaPasoId,
          familia: paso.familiaCodigo,
          n,
          copias: copias === 2 || copias === 3 ? copias : 1,
        },
      ];
    }),
  );
}

type Grupo = {
  soporte: SoporteRectangular;
  piezas: PiezaMedida[];
  vistas: VistaMaterial[];
  separado: number;
};

/** Sólo se comparan piezas rectangulares explícitas. No reconstruimos por
 * aproximación trabajos registrados, formas irregulares ni pliegos patrón. */
export function gruposCompatibles(vistas: VistaMaterial[]) {
  const grupos = new Map<string, Grupo>();
  for (const vista of vistas) {
    const { n, item, varianteId } = vista;
    const v = n.visualConfig;
    const base = n.substrates[0];
    if (
      !v ||
      !base ||
      !varianteId ||
      item.listoEnMostrador ||
      vista.material?.asignacionNestingCompuesto ||
      item.distribucionEntregas?.entregas.length ||
      vista.copias !== 1 ||
      n.composicionCompuesta ||
      n.layoutRegistradoLoteId ||
      n.layoutVinculadoGeometriaVectorial ||
      n.commonLine ||
      n.estrategiaDisposicion === "composicion_original" ||
      n.pliegoImpresionSeleccionado ||
      n.metricasRaw?.layoutHeredadoDeImpresion ||
      n.solucionNesting ||
      n.outputsCanonicos?.plan_imposicion ||
      v.panelizado?.enabled ||
      v.pieceBleedMm ||
      v.manejoPlaca ||
      !v.margins ||
      !v.spacing ||
      !v.usableArea ||
      !["grid-2d-multi", "shelf-rollo", "maxrects-rollo"].includes(n.algorithm) ||
      n.placements.length !== n.piezasAcomodadas ||
      !n.placements.length ||
      n.placements.length > MAX_PIEZAS_ACOMODO ||
      n.placements.some(
        (p) =>
          (p.panelCount && p.panelCount > 1) ||
          (p.meta && typeof p.meta === "object" && "contornos" in p.meta),
      ) ||
      n.substrates.some(
        (s) =>
          s.kind !== base.kind ||
          s.widthMm !== base.widthMm ||
          (s.kind === "sheet" &&
            (s.count !== 1 || base.kind !== "sheet" || s.heightMm !== base.heightMm)),
      )
    )
      continue;
    const { leftMm, rightMm, topMm, bottomMm } = v.margins;
    const { horizontalMm, verticalMm } = v.spacing;
    if (
      v.printableArea &&
      (v.printableArea.xMm !== v.usableArea.xMm ||
        v.printableArea.yMm !== v.usableArea.yMm ||
        v.printableArea.widthMm !== v.usableArea.widthMm ||
        v.printableArea.heightMm !== v.usableArea.heightMm)
    )
      continue;
    if (
      v.usableArea.xMm !== leftMm ||
      v.usableArea.yMm !== topMm ||
      Math.abs(v.usableArea.widthMm - (base.widthMm - leftMm - rightMm)) > 0.01 ||
      (base.kind === "sheet" &&
        Math.abs(v.usableArea.heightMm - (base.heightMm - topMm - bottomMm)) > 0.01)
    )
      continue;
    const soporte = {
      anchoMm: base.widthMm,
      altoMm: base.kind === "sheet" ? base.heightMm : null,
      margins: { leftMm, rightMm, topMm, bottomMm },
      spacing: { horizontalMm, verticalMm },
      allowRotation: v.allowRotation,
    };
    const clave = JSON.stringify([
      varianteId,
      vista.familia,
      n.maquina?.id,
      vista.recurso,
      n.algorithm,
      soporte,
      item.jobContext?.caras ?? 1,
    ]);
    const grupo: Grupo = grupos.get(clave) ?? { soporte, piezas: [], vistas: [], separado: 0 };
    grupo.vistas.push(vista);
    grupo.separado += n.substrates.reduce(
      (suma, s) => suma + (s.kind === "sheet" ? s.count : s.lengthMm / 1000),
      0,
    );
    for (const p of n.placements) {
      const anchoMm = p.rotated ? p.heightMm : p.widthMm,
        altoMm = p.rotated ? p.widthMm : p.heightMm;
      const anterior = grupo.piezas.find((t) => t.anchoMm === anchoMm && t.altoMm === altoMm);
      if (anterior) anterior.cantidad++;
      else if (grupo.piezas.length <= 40) grupo.piezas.push({ anchoMm, altoMm, cantidad: 1 });
    }
    grupos.set(clave, grupo);
  }
  return [...grupos.values()].filter(
    (g) =>
      g.vistas.length > 1 &&
      new Set(g.vistas.map((v) => v.item.id)).size === g.vistas.length &&
      g.piezas.length <= 40 &&
      g.piezas.reduce((a, p) => a + p.cantidad, 0) <= MAX_PIEZAS_ACOMODO,
  );
}
