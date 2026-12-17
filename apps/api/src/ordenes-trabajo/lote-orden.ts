import { demandaDesdeTiempo } from '../eta/motor/demanda-humana';
import {
  dimensionesMaterial,
  normalizeMaterialUnit,
} from '../inventario/material-units';
import { asignarMonto } from '../motor-universal/reparto-nesting';
import type {
  LoteNestingCompuestoSnapshot,
  PasoEjecutado,
  NestingEjecutado,
} from '../motor-universal/tipos';
import {
  acomodarRectangulos,
  type SoporteRectangular,
} from '../trabajos-medida/acomodo-rectangular';
import {
  MAX_PIEZAS_ACOMODO,
  type PiezaMedida,
} from '../trabajos-medida/piezas-medida';
import { applyCostingStrategy } from '../productos-servicios/nesting/costing';

export type SeleccionLoteOT = { indice: number; rutaPasoId: string };
export type PedidoLoteOT = { participantes: SeleccionLoteOT[]; huella: string };
export type FuenteLoteOT = {
  nombre: string;
  productoId?: string | null;
  trazabilidad: unknown;
  costos: unknown;
  contexto: unknown;
  cantidad: number;
  listo?: boolean;
  distribuido?: boolean;
  asignado?: boolean;
};
type Costos = {
  total: number;
  unitario: number;
  tiempoTotal: number;
  materialesTotal: number;
};
export type MarcaLoteOT = {
  id: string;
  indice: number;
  rutaPasoId: string;
  operativo: boolean;
  pedido: PedidoLoteOT;
  lote?: LoteNestingCompuestoSnapshot;
};
type Traza = {
  pasos: (PasoEjecutado & { soloCosto?: boolean; estacionManualId?: string })[];
  loteOrden?: MarcaLoteOT;
  costos?: Costos;
  trabajoMedida?: Record<string, number>;
};
export function marcaLoteOT(traza: unknown) {
  return (traza as Traza | null)?.loteOrden;
}

function exigir(valor: unknown, mensaje: string): asserts valor {
  if (!valor) throw new Error(mensaje);
}
const red = (n: number, dec = 6) =>
  Math.round((n + Number.EPSILON) * 10 ** dec) / 10 ** dec;
const positivo = (n: number) => Number.isFinite(n) && n > 0;

// Identifica el cálculo visto antes de guardar. Nunca autoriza importes:
// la API reconstruye el lote exclusivamente con sus propias cotizaciones.
function huella(valor: unknown) {
  const cadena = JSON.stringify(valor);
  let a = 2166136261,
    b = 5381;
  for (let i = 0; i < cadena.length; i++) {
    const c = cadena.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619);
    b = Math.imul(b, 33) ^ c;
  }
  return (
    (a >>> 0).toString(16).padStart(8, '0') +
    (b >>> 0).toString(16).padStart(8, '0')
  );
}

function revisar(f: FuenteLoteOT, sel: SeleccionLoteOT, dec: number) {
  const t = f?.trazabilidad as Traza;
  const costos = f?.costos as Costos;
  const job = f?.contexto as {
    caras?: number;
    tipoCopia?: number;
    _centroCopiado?: unknown;
    trabajoMedida?: { costos?: { modo: string } };
  } | null;
  exigir(
    t &&
      !t.loteOrden &&
      !f.listo &&
      !f.distribuido &&
      !f.asignado &&
      !job?._centroCopiado &&
      ![2, 3].includes(Number(job?.tipoCopia)),
    'Revisá las entregas, los operadores y los lotes existentes antes de agrupar.',
  );
  exigir(
    job?.trabajoMedida?.costos?.modo !== 'TOTAL',
    'Desglosá el costo estimado para poder recalcular el soporte.',
  );
  const pasos = t.pasos?.filter(
    (p) => p.rutaPasoId === sel.rutaPasoId && p.activado && !p.soloCosto,
  );
  exigir(
    sel.rutaPasoId && pasos?.length === 1,
    'Elegí pasos propios de cada producto. Los componentes conservan su planificación interna.',
  );
  const paso = pasos[0];
  exigir(
    !paso.tercerizado &&
      !paso.operacionesInternas?.length &&
      !paso.operacionesIncorporacion?.length &&
      !paso.materialSinImpresion,
    'El paso tiene operaciones internas o externas que deben seguir separadas.',
  );
  const tiempo = paso.tiempo;
  exigir(
    !tiempo?.procesamientoCorte &&
      !paso.mutacionAplicada &&
      !paso.ojalesLayout?.length,
    'El paso tiene instrucciones de corte o terminaciones individuales.',
  );
  exigir(
    tiempo &&
      positivo(tiempo.totalMin) &&
      [
        tiempo.costo,
        tiempo.tarifaHora ?? 0,
        tiempo.setupMin,
        tiempo.cleanupMin,
      ].every((v) => Number.isFinite(v) && v >= 0) &&
      tiempo.totalMin + 1e-6 >= tiempo.setupMin + tiempo.cleanupMin,
    'Completá las horas y la tarifa del paso antes de agrupar.',
  );
  const n = paso.nestingResult as NestingEjecutado & {
    metricasRaw?: { layoutHeredadoDeImpresion?: unknown };
    composicionCompuesta?: unknown;
    layoutVinculadoGeometriaVectorial?: unknown;
    commonLine?: unknown;
    estrategiaDisposicion?: string;
    outputsCanonicos?: Record<string, unknown>;
  };
  const v = n?.visualConfig;
  const base = n?.substrates?.[0];
  exigir(
    v?.margins &&
      v.spacing &&
      v.usableArea &&
      base &&
      ['grid-2d-multi', 'shelf-rollo', 'maxrects-rollo'].includes(
        n.algorithm,
      ) &&
      !n.composicionCompuesta &&
      !n.loteNestingCompuesto &&
      !n.layoutRegistradoLoteId &&
      !n.layoutVinculadoGeometriaVectorial &&
      !n.commonLine &&
      !n.solucionNesting &&
      !n.pliegoImpresionSeleccionado &&
      !n.outputsCanonicos?.plan_imposicion &&
      n.estrategiaDisposicion !== 'composicion_original' &&
      !v.panelizado?.enabled &&
      !v.pieceBleedMm &&
      !v.manejoPlaca &&
      !n.metricasRaw?.layoutHeredadoDeImpresion &&
      n.placements?.length > 0 &&
      n.placements.length === n.piezasAcomodadas &&
      n.placements.length <= MAX_PIEZAS_ACOMODO,
    'Solo se pueden agrupar acomodos rectangulares completos e independientes.',
  );
  const { leftMm, rightMm, topMm, bottomMm } = v.margins;
  const { horizontalMm, verticalMm } = v.spacing;
  const rollo = base.kind === 'roll';
  const soporte: SoporteRectangular = {
    anchoMm: base.widthMm,
    altoMm: base.kind === 'sheet' ? base.heightMm : null,
    margins: { leftMm, rightMm, topMm, bottomMm },
    spacing: { horizontalMm, verticalMm },
    allowRotation: v.allowRotation === true,
  };
  const u = v.usableArea,
    imprimible = v.printableArea;
  exigir(
    n.substrates.every(
      (s) =>
        s.kind === base.kind &&
        s.widthMm === base.widthMm &&
        (s.kind === 'roll'
          ? positivo(s.lengthMm)
          : s.count === 1 && s.heightMm === soporte.altoMm),
    ) &&
      u.xMm === leftMm &&
      u.yMm === topMm &&
      Math.abs(u.widthMm + leftMm + rightMm - base.widthMm) < 0.01 &&
      (rollo ||
        Math.abs(u.heightMm + topMm + bottomMm - soporte.altoMm!) < 0.01) &&
      (!imprimible ||
        (imprimible.xMm === u.xMm &&
          imprimible.yMm === u.yMm &&
          imprimible.widthMm === u.widthMm &&
          imprimible.heightMm === u.heightMm)),
    'El formato o el área imprimible cambian entre soportes.',
  );
  const materiales = paso.materiales?.filter(
    (m) =>
      m.tipoLineaCosto === 'MATERIAL' &&
      (!n.sustrato?.materialVarianteId ||
        m.materialVarianteId === n.sustrato.materialVarianteId),
  );
  exigir(
    materiales?.length === 1,
    'El paso debe identificar un único soporte principal.',
  );
  const m = materiales[0];
  exigir(
    m.materialVarianteId &&
      !m.asignacionNestingCompuesto &&
      !m.papelDerivado &&
      positivo(m.costoTotal),
    'Revisá el precio, el origen y la asignación del soporte.',
  );
  const detalle = m.detalleCosteoNesting;
  const estrategia =
    detalle?.strategy ??
    m.estrategiaCosto ??
    n.costingPreview?.strategy ??
    'simple';
  const unidad = normalizeMaterialUnit(m.unidad ?? '');
  exigir(
    (rollo
      ? unidad === 'metro_lineal'
      : !!detalle || ['hoja', 'placa', 'pliego'].includes(unidad)) &&
      (estrategia === 'simple' || estrategia === 'consumed-length'),
    'La estrategia de costeo no permite reproducir el ahorro con estos datos.',
  );
  const precio = detalle?.unitPrice ?? m.precioUnitario;
  const merma = m.mermaAdicional?.porcentaje ?? 0;
  exigir(
    positivo(precio) &&
      merma >= 0 &&
      Number.isFinite(merma) &&
      costos &&
      positivo(costos.total) &&
      positivo(f.cantidad) &&
      positivo(paso.costoTotal) &&
      [costos.materialesTotal, costos.tiempoTotal].every(
        (c) => Number.isFinite(c) && c >= 0,
      ),
    'Faltan costos confiables de la cotización.',
  );
  const maq = tiempo.maquinaId ?? n.maquina?.id;
  exigir(
    !n.maquina?.id || !tiempo.maquinaId || n.maquina.id === tiempo.maquinaId,
    'La máquina del plano no coincide con la del paso.',
  );
  const largoRollo =
    rollo && m.contextoUnidadesSnapshot
      ? dimensionesMaterial(m.contextoUnidadesSnapshot).length
      : null;
  const estacion = paso.estacionManualId;
  exigir(
    maq || estacion || tiempo.centroCostoId,
    'Falta identificar el recurso donde se hará el trabajo.',
  );
  const preparacion = !!maq && tiempo.origenTiempo !== 'manual_comercial';
  exigir(
    !preparacion ||
      !(tiempo.setupMin + tiempo.cleanupMin) ||
      positivo(tiempo.tarifaHora ?? 0),
    'Falta la tarifa para recalcular la preparación de máquina.',
  );
  const firma = JSON.stringify([
    soporte,
    largoRollo,
    n.algorithm,
    m.materialVarianteId,
    unidad,
    estrategia,
    precio,
    merma,
    paso.familiaCodigo,
    paso.plantillaCodigo,
    paso.nombreVisible?.trim().toLowerCase(),
    estacion,
    maq,
    tiempo.centroCostoId,
    tiempo.tarifaHora,
    tiempo.dotacionOperarios,
    n.perfil?.id,
    n.tecnologia,
    n.modoColor,
    n.carasProcesadas ?? 1,
    [...(n.tintasAdicionales ?? [])].sort(),
    job?.caras ?? 1,
    tiempo.operacionMaquina,
    preparacion,
  ]);
  const piezas = n.placements.map((p) => {
    exigir(
      positivo(p.widthMm) &&
        positivo(p.heightMm) &&
        !(p.panelCount && p.panelCount > 1) &&
        !(p.meta && typeof p.meta === 'object' && 'contornos' in p.meta),
      'El lote contiene piezas panelizadas o vectoriales.',
    );
    return {
      anchoMm: p.rotated ? p.heightMm : p.widthMm,
      altoMm: p.rotated ? p.widthMm : p.heightMm,
      cantidad: 1,
    };
  });
  const area = piezas.reduce((s, p) => s + p.anchoMm * p.altoMm, 0);
  const consumo = n.substrates.reduce(
    (s, b) => s + (b.kind === 'roll' ? b.lengthMm / 1000 : b.count),
    0,
  );
  const costear = (
    plano: Pick<
      NestingEjecutado,
      'placements' | 'substrates' | 'aprovechamientoPct'
    >,
    unidades: number,
    util: number,
  ) => {
    if (rollo) return precio * unidades;
    return applyCostingStrategy({
      strategy: estrategia,
      unitPrice: precio,
      unitsNeeded: unidades,
      totalPieces: plano.placements.length,
      nesting: {
        algorithm: 'grid-2d-multi',
        placements: plano.placements,
        substrates: plano.substrates,
        metrics: {
          areaUtilMm2: util,
          areaTotalMm2: soporte.anchoMm * soporte.altoMm!,
          aprovechamientoPct: plano.aprovechamientoPct,
          trailingMarginMm:
            soporte.anchoMm > soporte.altoMm! ? rightMm : bottomMm,
        },
      },
    }).totalCost;
  };
  exigir(
    Math.abs(costear(n, consumo, area) * (1 + merma / 100) - m.costoTotal) <=
      0.5 * 10 ** -dec + 1e-6,
    'El costo individual no coincide con los soportes del plano. Volvé a cotizar.',
  );
  return {
    f,
    sel,
    t,
    costos,
    paso,
    tiempo,
    n,
    soporte,
    m,
    precio,
    merma,
    preparacion,
    firma,
    piezas,
    area,
    consumo,
    costear,
    largoRollo,
  };
}

export function planificarLoteOT(
  fuentes: FuenteLoteOT[],
  seleccion: SeleccionLoteOT[],
  dec: number,
  idPersistido?: string,
) {
  exigir(
    seleccion.length >= 2 &&
      seleccion.length <= MAX_PIEZAS_ACOMODO &&
      new Set(seleccion.map((x) => x.indice)).size === seleccion.length,
    'Seleccioná productos diferentes de la misma orden.',
  );
  exigir(
    seleccion.every(
      (s) =>
        Number.isInteger(s.indice) &&
        s.indice >= 0 &&
        s.indice < fuentes.length,
    ),
    'Falta un producto de la agrupación.',
  );
  const entradas = seleccion.map((sel) =>
    revisar(fuentes[sel.indice], sel, dec),
  );
  exigir(
    entradas.reduce((n, e) => n + e.piezas.length, 0) <= MAX_PIEZAS_ACOMODO,
    'Demasiadas piezas para un solo lote.',
  );
  const primero = entradas[0];
  exigir(
    entradas.every((e) => e.firma === primero.firma),
    'Revisá el material, formato, caras, máquina, perfil, terminación y tarifa. Los pasos deben ser compatibles.',
  );
  const piezas: PiezaMedida[] = [];
  const origenes = new Map<string, number[]>();
  for (const e of entradas)
    for (const p of e.piezas) {
      const clave = p.anchoMm + 'x' + p.altoMm;
      const ids = origenes.get(clave) ?? [];
      ids.push(e.sel.indice);
      origenes.set(clave, ids);
      const igual = piezas.find(
        (o) => o.anchoMm === p.anchoMm && o.altoMm === p.altoMm,
      );
      if (igual) igual.cantidad++;
      else piezas.push({ ...p });
    }
  exigir(piezas.length <= 40, 'El lote admite hasta 40 formatos diferentes.');
  const plano = acomodarRectangulos(piezas, primero.soporte);
  exigir(plano, 'Las piezas no entran en un acomodo conjunto válido.');
  exigir(
    !primero.largoRollo || plano.cantidadCalculada <= primero.largoRollo,
    'El acomodo supera el largo de un rollo. Dividí el trabajo.',
  );
  const pesos = entradas.map((e) => e.area);
  const area = pesos.reduce((a, b) => a + b, 0);
  const separado = entradas.reduce((s, e) => s + e.consumo, 0);
  const costoAnterior = entradas.reduce((s, e) => s + e.m.costoTotal, 0);
  const costoMaterialTotal = red(
    primero.costear(plano, plano.cantidadCalculada, area) *
      (1 + primero.merma / 100),
    dec,
  );
  exigir(
    plano.cantidadCalculada <= separado + 1e-8 &&
      costoMaterialTotal >= 0 &&
      costoMaterialTotal < costoAnterior - 1e-6,
    'El lote no reduce el costo del material o necesita más soporte.',
  );
  const setup = Math.max(...entradas.map((e) => e.tiempo.setupMin));
  const limpieza = Math.max(...entradas.map((e) => e.tiempo.cleanupMin));
  const tarifa = primero.tiempo.tarifaHora ?? 0;
  const ajustes = (valores: number[], total: number) =>
    primero.preparacion ? asignarMonto(total, pesos) : valores;
  const setups = ajustes(
    entradas.map((e) => e.tiempo.setupMin),
    setup,
  );
  const limpiezas = ajustes(
    entradas.map((e) => e.tiempo.cleanupMin),
    limpieza,
  );
  const materiales = asignarMonto(costoMaterialTotal, pesos);
  const firma = huella([
    primero.firma,
    entradas.map((e) => [
      e.sel.indice,
      e.sel.rutaPasoId,
      e.f.cantidad,
      e.piezas.map((p) => [p.anchoMm, p.altoMm]),
      e.m.costoTotal,
      e.costos.total,
      e.tiempo.totalMin,
      e.tiempo.setupMin,
      e.tiempo.cleanupMin,
      e.tiempo.costo,
    ]),
    dec,
    costoMaterialTotal,
  ]);
  const id = idPersistido ?? 'ot-' + firma;
  const pedido: PedidoLoteOT = {
    participantes: seleccion.map(({ indice, rutaPasoId }) => ({
      indice,
      rutaPasoId,
    })),
    huella: firma,
  };
  const porItem = new Map<number, string[]>();
  const placements = plano.placements.map((p, i) => {
    const clave = p.rotated
      ? p.heightMm + 'x' + p.widthMm
      : p.widthMm + 'x' + p.heightMm;
    const indice = origenes.get(clave)?.shift();
    exigir(
      indice !== undefined,
      'No se pudo identificar el producto de una pieza.',
    );
    const pieceId = 'P' + (indice + 1) + '-' + (i + 1);
    const ids = porItem.get(indice) ?? [];
    ids.push(pieceId);
    porItem.set(indice, ids);
    return {
      ...p,
      pieceId,
      meta: {
        label: pieceId,
        productoIndice: indice,
        productoNombre: fuentes[indice].nombre,
      },
    };
  });
  const nestingResult = {
    ...plano,
    placements,
    sustrato: {
      materialVarianteId: primero.m.materialVarianteId,
      nombre: primero.m.materialDisplayName || primero.m.materialNombre,
    },
    maquina: primero.n.maquina,
    perfil: primero.n.perfil,
  } as NestingEjecutado;
  const participantes = entradas.map((e, i) => ({
    componenteCodigo: 'P' + (e.sel.indice + 1),
    productoId: e.f.productoId || 'medida',
    pasoClave: e.sel.rutaPasoId,
    rutaPasoId: e.sel.rutaPasoId,
    piezas: porItem.get(e.sel.indice)!,
    areaUtilMm2: e.area,
    porcentajeAsignacion: red((e.area * 100) / area),
    costoMaterialAsignado: materiales[i],
    costoPreparacionAsignado: red(((setups[i] + limpiezas[i]) * tarifa) / 60),
    esPasoOperativo: i === 0,
  }));
  const minutosAntes = entradas.reduce((s, e) => s + e.tiempo.totalMin, 0);
  const duraciones = entradas.map((e, i) =>
    red(
      e.tiempo.totalMin -
        e.tiempo.setupMin -
        e.tiempo.cleanupMin +
        setups[i] +
        limpiezas[i],
    ),
  );
  const duracionEstimadaMin = red(duraciones.reduce((a, b) => a + b, 0));
  const costoPreparacionTotal = participantes.reduce(
    (s, p) => s + p.costoPreparacionAsignado,
    0,
  );
  const lote: LoteNestingCompuestoSnapshot = {
    id,
    versionContrato: 1,
    estado: 'CONGELADO',
    firmaCompatibilidad: firma,
    materialVarianteId: primero.m.materialVarianteId,
    materialNombre: primero.m.materialDisplayName || primero.m.materialNombre,
    participantes,
    nestingResult,
    costoMaterialTotal,
    costoPreparacionTotal,
    costoTotalAsignado: red(costoMaterialTotal + costoPreparacionTotal),
    duracionEstimadaMin,
  };
  const lineas = entradas.map((e, i) => {
    const dm = materiales[i] - e.m.costoTotal;
    const dt = red(((duraciones[i] - e.tiempo.totalMin) * tarifa) / 60);
    const total = red(e.costos.total + dm + dt);
    const costoTiempo = red(e.tiempo.costo + dt);
    exigir(
      [total, costoTiempo, materiales[i], duraciones[i]].every(
        (x) => Number.isFinite(x) && x >= 0,
      ),
      'La preparación no se puede separar del costo de este paso.',
    );
    exigir(
      e.costos.materialesTotal + dm >= -1e-6 &&
        e.costos.tiempoTotal + dt >= -1e-6,
      'El desglose de costos no coincide con el cálculo del paso.',
    );
    const costos = {
      ...e.costos,
      materialesTotal: red(e.costos.materialesTotal + dm),
      tiempoTotal: red(e.costos.tiempoTotal + dt),
      total,
      unitario: red(total / e.f.cantidad),
    };
    const tiempo = {
      ...e.tiempo,
      setupMin: setups[i],
      cleanupMin: limpiezas[i],
      totalMin: duraciones[i],
      costo: costoTiempo,
    };
    if (e.preparacion)
      tiempo.demandaHumana = demandaDesdeTiempo({
        ...tiempo,
        demandaHumana: null,
      });
    const cantidad = red(
      materiales[i] / (e.m.precioUnitario > 0 ? e.m.precioUnitario : e.precio),
      8,
    );
    const cantidadTrabajo = red(cantidad / (1 + e.merma / 100), 8);
    const material = {
      ...e.m,
      costoTotal: materiales[i],
      cantidad,
      mermaAdicional: e.merma
        ? {
            porcentaje: e.merma,
            cantidadTrabajo,
            cantidadMerma: red(cantidad - cantidadTrabajo, 8),
          }
        : undefined,
      asignacionNestingCompuesto: {
        loteId: id,
        costoIndependiente: e.m.costoTotal,
        costoAsignado: materiales[i],
        porcentajeAsignacion: participantes[i].porcentajeAsignacion,
      },
    };
    const paso = {
      ...e.paso,
      tiempo,
      nestingResult: {
        ...e.n,
        loteNestingCompuesto: {
          loteId: id,
          firmaCompatibilidad: firma,
          esPasoOperativo: i === 0,
        },
      },
      costoTotal: red(e.paso.costoTotal + dm + dt),
      materiales: e.paso.materiales!.map((m) => (m === e.m ? material : m)),
    };
    const marca: MarcaLoteOT = {
      id,
      indice: e.sel.indice,
      rutaPasoId: e.sel.rutaPasoId,
      operativo: i === 0,
      pedido,
      ...(i === 0 ? { lote } : {}),
    };
    const medida = e.t.trabajoMedida;
    const traza = {
      ...e.t,
      ...(medida &&
        Number.isFinite(medida.costoTotal) && {
          trabajoMedida: {
            ...medida,
            costoTotal: total,
            costosVariables: red(medida.costosVariables + dm),
            costoDirecto: red(medida.costoDirecto + dm),
            costoInterno: red(medida.costoInterno + dt),
          },
        }),
      costos,
      loteOrden: marca,
      pasos: e.t.pasos.map((p) => (p === e.paso ? paso : p)),
    };
    return {
      indice: e.sel.indice,
      traza,
      costos,
      marca,
      ahorro: red(-dm - dt),
    };
  });
  const ahorro = red(lineas.reduce((s, l) => s + l.ahorro, 0));
  exigir(ahorro > 0, 'El costo total del lote no mejora la orden.');
  return { pedido, lote, lineas, ahorro, separado, minutosAntes };
}
export type PlanLoteOT = ReturnType<typeof planificarLoteOT>;
