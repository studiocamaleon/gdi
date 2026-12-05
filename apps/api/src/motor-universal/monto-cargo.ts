import type { JobContext } from './tipos';

/**
 * F.2.7 — Calcula el monto del cargo según su modoCalculo.
 * Lee del configJson (puede haber override en la asociación producto/paso).
 */
export function calcularMontoCargo(
  modoCalculo: string,
  config: Record<string, unknown> | null,
  jobContext: JobContext,
  subtotalBase: number,
): number {
  if (!config) throw new Error('falta configJson');

  const numeroNoNegativo = (value: unknown, campo: string): number => {
    const numero = Number(value);
    if (!Number.isFinite(numero) || numero < 0) {
      throw new Error(`${campo} debe ser un número finito mayor o igual a 0`);
    }
    return numero;
  };

  if (modoCalculo === 'MONTO_FIJO_PLANO') {
    // Si hay zonas (ej: viático), buscar la zona elegida en el JobContext
    const zonas = config.zonas as
      | Array<{ codigo: string; monto: number }>
      | undefined;
    if (zonas && jobContext.zonaInstalacion) {
      const zona = zonas.find((z) => z.codigo === jobContext.zonaInstalacion);
      if (zona) return numeroNoNegativo(zona.monto, 'zonas[].monto');
    }
    // Sino, usar el monto fijo
    if (config.monto === undefined || config.monto === null) {
      throw new Error('falta monto');
    }
    return numeroNoNegativo(config.monto, 'monto');
  }

  if (modoCalculo === 'PORCENTAJE_SOBRE_BASE') {
    const valorPct = config.porcentaje ?? config.porcentajeDefault;
    if (valorPct === undefined || valorPct === null) {
      throw new Error('falta porcentaje');
    }
    const pct = numeroNoNegativo(valorPct, 'porcentaje');
    return (subtotalBase * pct) / 100;
  }

  if (modoCalculo === 'POR_UNIDAD_INPUT') {
    if (
      config.precioPorUnidad === undefined ||
      config.precioPorUnidad === null
    ) {
      throw new Error('falta precioPorUnidad');
    }
    const precioPorUnidad = numeroNoNegativo(
      config.precioPorUnidad,
      'precioPorUnidad',
    );
    const inputCantidad =
      typeof config.inputCantidad === 'string' ? config.inputCantidad : '';
    if (!inputCantidad) throw new Error('falta inputCantidad');
    const valorInput = numeroNoNegativo(
      (jobContext as Record<string, unknown>)[inputCantidad],
      inputCantidad,
    );
    return precioPorUnidad * valorInput;
  }

  throw new Error(`modoCalculo desconocido: ${modoCalculo}`);
}

/** El override de una asociación pisa sólo las claves que declara. Antes
 * reemplazaba todo el objeto y podía borrar, por ejemplo, la unidad o el
 * inputCantidad heredados del catálogo. */
export function combinarConfigCargo(
  base: unknown,
  override: unknown,
): Record<string, unknown> | null {
  const toRecord = (value: unknown) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  const merged = { ...toRecord(base), ...toRecord(override) };
  return Object.keys(merged).length > 0 ? merged : null;
}
