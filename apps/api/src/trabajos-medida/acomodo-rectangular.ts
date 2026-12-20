import { nestGrid2DMulti } from '../productos-servicios/nesting/algorithms/grid-2d-multi';
import { evaluateGranFormatoMixedShelfLayout } from '../productos-servicios/nesting/algorithms/shelf-rollo';
import {
  MAX_PIEZAS_ACOMODO,
  medirPiezas,
  type PiezaMedida,
} from './piezas-medida';

export type SoporteRectangular = {
  anchoMm: number;
  altoMm: number | null;
  margins: { leftMm: number; rightMm: number; topMm: number; bottomMm: number };
  spacing: { horizontalMm: number; verticalMm: number };
  allowRotation: boolean;
};

/** Usa los algoritmos productivos para un soporte rectangular sin panelizado.
 * La comparación en la ficha no escribe sobre el resultado de cada producto. */
export function acomodarRectangulos(
  piezas: PiezaMedida[],
  soporte: SoporteRectangular,
) {
  const total = medirPiezas(piezas);
  if (!total || total.unidades > MAX_PIEZAS_ACOMODO) return null;
  const { anchoMm, altoMm, margins, spacing, allowRotation } = soporte;
  const { leftMm, rightMm, topMm, bottomMm } = margins;
  const anchoUtil = anchoMm - leftMm - rightMm;
  if (
    ![anchoMm, ...Object.values(margins), ...Object.values(spacing)].every(
      (v) => Number.isFinite(v) && v >= 0,
    ) ||
    anchoUtil <= 0 ||
    (altoMm !== null &&
      (!Number.isFinite(altoMm) || altoMm <= topMm + bottomMm))
  )
    return null;
  const base = {
    piezasAcomodadas: total.unidades,
    visualConfig: {
      margins,
      spacing,
      allowRotation,
      usableArea: { xMm: leftMm, yMm: topMm, widthMm: anchoUtil, heightMm: 0 },
    },
  };
  if (altoMm !== null) {
    const resultado = nestGrid2DMulti(
      piezas.map((p, i) => ({
        id: String(i + 1),
        widthMm: p.anchoMm,
        heightMm: p.altoMm,
        quantity: p.cantidad,
      })),
      { kind: 'sheet', widthMm: anchoMm, heightMm: altoMm, margins },
      {
        allowRotation,
        separationHMm: spacing.horizontalMm,
        separationVMm: spacing.verticalMm,
      },
    );
    if (resultado.placements.length !== total.unidades) return null;
    base.visualConfig.usableArea.heightMm = altoMm - topMm - bottomMm;
    return {
      ...base,
      algorithm: 'grid-2d-multi' as const,
      unidad: 'pliegos' as const,
      cantidadCalculada: resultado.substrates.length,
      aprovechamientoPct: resultado.metrics.aprovechamientoPct,
      substrates: resultado.substrates,
      placements: resultado.placements,
    };
  }
  const rollo = evaluateGranFormatoMixedShelfLayout({
    printableWidthMm: anchoUtil,
    marginLeftMm: leftMm,
    marginStartMm: topMm,
    marginEndMm: bottomMm,
    separacionHorizontalMm: spacing.horizontalMm,
    separacionVerticalMm: spacing.verticalMm,
    permitirRotacion: allowRotation,
    medidas: piezas,
  });
  if (
    !rollo ||
    rollo.placements.length !== total.unidades ||
    !(rollo.consumedLengthMm > 0)
  )
    return null;
  const lengthMm = rollo.consumedLengthMm;
  base.visualConfig.usableArea.heightMm = lengthMm - topMm - bottomMm;
  return {
    ...base,
    algorithm: 'shelf-rollo' as const,
    unidad: 'm_lineales' as const,
    cantidadCalculada: lengthMm / 1000,
    consumedLengthMm: lengthMm,
    aprovechamientoPct:
      Math.round((total.m2 * 1e10) / (anchoMm * lengthMm)) / 100,
    substrates: [{ kind: 'roll' as const, widthMm: anchoMm, lengthMm }],
    placements: rollo.placements.map((p) => ({
      pieceId: p.id,
      substrateIndex: 0,
      widthMm: p.widthMm,
      heightMm: p.heightMm,
      rotated: p.rotated,
      xMm: p.centerXMm - p.widthMm / 2,
      yMm: p.centerYMm - p.heightMm / 2,
    })),
  };
}
