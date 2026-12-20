/** Las medidas físicas quedan en mm. Sólo se redondea la cantidad comercial,
 * una vez, después de sumar las piezas de todas las medidas. */
export interface PiezaMedida {
  anchoMm: number;
  altoMm: number;
  cantidad: number;
}

export interface FormatoMedida {
  piezas: PiezaMedida[];
  varianteId?: string;
  operacionClave?: string;
  margenMm: number;
  separacionMm: number;
  rotar: boolean;
}

export function medirPiezas(piezas: PiezaMedida[]) {
  if (!piezas.length || piezas.length > 40) return null;
  let unidades = 0;
  let areaMm2 = 0;
  for (const { anchoMm, altoMm, cantidad } of piezas) {
    if (
      ![anchoMm, altoMm].every(
        (v) => Number.isFinite(v) && v >= 1 && v <= 100000,
      ) ||
      !Number.isInteger(cantidad) ||
      cantidad < 1 ||
      cantidad > 100000
    )
      return null;
    unidades += cantidad;
    areaMm2 += anchoMm * altoMm * cantidad;
  }
  const m2 = areaMm2 / 1e6;
  return {
    unidades,
    m2,
    facturable: Math.round((m2 + Number.EPSILON) * 100) / 100,
  };
}

export const MAX_PIEZAS_ACOMODO = 500;
