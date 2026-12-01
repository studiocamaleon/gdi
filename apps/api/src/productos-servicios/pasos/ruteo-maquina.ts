import { resolverFamilia } from './familias';

/** M-0 es una ejecución válida sin máquina. La ausencia de datos de una
 * familia desconocida no autoriza a tratar una OT histórica como manual. */
export function admitePasoSinMaquina(codigo: string, tipoEjecucion?: string): boolean {
  return tipoEjecucion === 'material' || resolverFamilia(codigo)?.relacionMaquinaSoportada?.includes('M-0') === true;
}

/** Los presupuestos anteriores al indicador explícito conservan el modo de
 * color en el nesting, o el nombre generado por el motor si no hubo nesting. */
export function esMaterialSinImpresion(paso: {
  materialSinImpresion?: boolean;
  familiaCodigo?: string;
  plantillaCodigo?: string | null;
  nombreVisible?: string | null;
  nestingResult?: { modoColor?: string | null };
  tiempo?: { totalMin?: number; maquinaId?: string | null };
  recursoManual?: { maquinaId?: string | null };
  tercerizado?: boolean;
  operacionesInternas?: unknown[];
  operacionesIncorporacion?: unknown[];
}): boolean {
  if (
    paso.tercerizado ||
    paso.tiempo?.totalMin !== 0 ||
    paso.tiempo.maquinaId ||
    paso.recursoManual?.maquinaId ||
    paso.operacionesInternas?.length ||
    paso.operacionesIncorporacion?.length
  ) return false;
  const familia = resolverFamilia(paso.familiaCodigo ?? '') ?? resolverFamilia(paso.plantillaCodigo ?? '');
  if (!familia?.esImpresion) return false;
  const modo = paso.nestingResult?.modoColor;
  if (modo != null) return modo === 'SIN_IMPRESION';
  return paso.materialSinImpresion === true || paso.nombreVisible === 'Material sin impresión';
}
