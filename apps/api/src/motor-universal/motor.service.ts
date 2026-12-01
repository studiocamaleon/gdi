import { seleccionarFuentesTira } from './iluminacion-tira-led';
import { ESTADOS_ACTIVACION, resolverEstadosActivacion, type ContextoEstados } from './estado-pasos';
import { cantidadManualKey, leerCantidadManual, usaCantidadManual, errorConfigCantidadManual, errorValorCantidadManual } from './cantidad-manual-paso';
import { precioPapelCortado } from '../inventario/precio-papel-cortado';
import {
  cantidadPapelCortado,
  planPapelDerivado,
} from '../inventario/papel-derivado';
import { cargarPapelesMotorCopiado } from '../centro-copiado/papeles-motor';
import { cargarAnilladoMotorCopiado } from '../centro-copiado/anillado-motor';
import {
  costosPasosPrecio,
  escalarCostosPasos,
} from '../productos-servicios/precio/costos-pasos-precio';
import type { CostosPasosPrecio } from '../productos-servicios/precio/aplicar-precio.types';
import { textoErrorLog } from '../common/log-seguro';
import { insertarPasosExtrasEnSecuencia, ordenarPasosConExtras } from '../productos-servicios/orden-pasos-producto';
import { contextoStockCotizacion, DisponibilidadCotizacion } from './disponibilidad-materiales';
import { inicioSinStock } from '../inventario/inicio-sin-stock';
import { CapacidadesEmpresaService } from '../suscripciones/capacidades-empresa.service';
import {
  capacidadesJobCopiado,
  capacidadesProductoCopiado,
} from '../suscripciones/capacidades-copiado';
import { capacidadesJobGeometria } from '../suscripciones/capacidades-geometria';
import { TipoCambioService } from '../cotizaciones/tipo-cambio.service';
import {
  monedaCotizacionContext,
  precioMaterialEnMonedaCotizacion,
} from '../cotizaciones/material-moneda-context';
import {
  materialUnitConversion,
  materialPriceContext,
  type MaterialUnitContext,
} from '../inventario/material-units';
import { admitePasoSinMaquina, esMaterialSinImpresion } from '../productos-servicios/pasos/ruteo-maquina';
import { demandaDesdeTiempo, combinarDemandas, leerModoOperacionMaquina } from '../eta/motor/demanda-humana';
import { lineasDesgasteCorte } from './repartir-operaciones-corte';
import { usaProcesamientoCorte, prepararProcesamientoCorte, calcularProcesamientoCorte } from './procesamiento-corte';
import { geometriaDeColeccion } from "./geometria-vectorial/geometria-coleccion";
import { adjuntarOperacionesGuardadas, longitudOperacion } from './geometria-vectorial/operaciones-vectoriales';
import { resolverFuentesProducto, atributosDeRevision } from '../productos-servicios/geometrias/resolver-fuentes';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { createHash, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { MAQUINA_DISPONIBLE_WHERE } from '../maquinaria/maquinaria-disponibilidad';
import {
  estrategiaNestingDeFamilia,
  fallbackSinLayoutDeFamilia,
  guardSinLayoutDeFamilia,
  primitivasDeFamilia,
  resolverFamilia,
} from '../productos-servicios/pasos/familias';
import {
  REGISTRO_AVISOS,
  REGISTRO_CANTIDAD_PROPIA,
  REGISTRO_COMPRA_SUSTRATO,
  REGISTRO_DESGASTE,
  REGISTRO_FACTOR_VELOCIDAD,
  REGISTRO_SELECCION_PERFIL,
  REGISTRO_TIEMPO_RUN,
  REGISTRO_FASES_RUN,
} from './primitivas';
import type {
  DefinicionFamiliaResuelta,
  GuardSinLayoutNesting,
} from '../productos-servicios/pasos/types';
import { evaluarRegla } from './evaluador-jsonlogic';
import { centrosDeTiemposExtra, leerTiemposExtra } from './tiempo-extra';
import { aplicarNivelAlPaso, resolverNivelPaso, perfilIdDelNivel } from './niveles-paso';
import { loadTarifasHorarias } from '../productos-servicios/costing/load-tarifas';
import { resolverCostoTercerizado } from './tercerizado-costo';
import { AplicarPrecioService } from '../productos-servicios/precio/aplicar-precio.service';
import { PreciosEspecialesClientesService } from '../productos-servicios/precio/precios-especiales-clientes/precios-especiales-clientes.service';
import type {
  ImpuestoSnapshot as PrecioImpuestoSnapshot,
  ComisionSnapshot as PrecioComisionSnapshot,
  PrecioConfig as TabPrecioConfig,
  BloquePrecioCompuestoOutput,
} from '../productos-servicios/precio/aplicar-precio.types';
import type {
  CotizarInput,
  CotizarOutput,
  CotizacionResultado,
  PasoEjecutado,
  ErrorMotor,
  ProductoCargado,
  PasoCargado,
  SlotCargado,
  JobContext,
  MaterialEjecutado,
  CargoDirectoEjecutado,
  CargoPasoCargado,
  EstructuraBastidorEjecutada,
  NestingEjecutado,
  NestingCostingPreview,
  TiempoManualConfig,
  MutacionAplicada,
  ComponenteDesgasteCargado,
  DefaultsFamiliaPaso,
  TiempoExtraEjecutado,
  ComponenteFabricadoCosteado,
} from './tipos';
import {
  esCorteSobreHojas,
  esSustratoRollo,
  fuenteMedidaEfectiva,
  getImposicionCaballeteConfig,
  hayPliegosImpresosHeredados,
  runNestingForPaso,
  type NestingDispatchOpts,
  type NestingDispatchResult,
} from './nesting-dispatcher';
import { NestingIrregularError } from './geometria-vectorial/nesting-irregular';
import { AnalisisVectorialAsyncService } from './geometria-vectorial/analisis-vectorial-async.service';
import {
  debeEjecutarNestingVectorial,
  debeEjecutarNestingRectangularCorte,
  resolverEstrategiaCosteoPaso,
  resolveNestingConfig,
  type MaterialResueltoParaNestingConfig,
  type NestingConfigResolved,
  type PrintSheetCandidateMaterial,
} from './nesting-config';
import {
  aplicarNestingCompuesto,
  leerExclusionNestingComponente,
  leerPoliticaNestingCompuesto,
} from './nesting-compuesto-shadow';
import { calcularOutputsCanonicos } from './outputs-canonicos';
import {
  capacidadesEmitidas,
  KEY_CAPACIDADES_POR_PASO,
  resolverHerenciaExplicita,
  type CapacidadEmitida,
} from '../productos-servicios/pasos/capacidades';
import {
  aplicarCentroDefault,
  productividadPropiaEfectiva,
  tiempoFijoEfectivoMin,
} from './familia-defaults';
import {
  duplicatorMasterQuantity,
  getConsumableChannelFromDetail,
  getPerfilConsumableChannels,
  isDuplicatorMasterDetail,
  PRINTER_TEMPLATES_WITH_MACHINE_CONSUMABLES,
  type ConsumableChannel,
} from '../maquinaria/consumibles-impresion';
import {
  applyCostingStrategy,
  type CostingStrategyKind,
} from '../productos-servicios/nesting/costing';
import { MAX_HOJAS_CABALLETE_DEFAULT } from '../productos-servicios/nesting/helpers/cuadernillo-imposicion';
import { RecetasProductoService } from '../productos-servicios/recetas-producto.service';
import { calculateSustratoToPliegoConversion } from '../productos-servicios/nesting/helpers/sustrato-to-pliego';
import {
  chargedBoundsAlongPlateLongAxis,
  resolvePlateAxes,
} from '../productos-servicios/nesting/helpers/plate-axis';
import {
  getModoColorsFromPerfil,
  MODO_COLOR_LABELS,
  modoColorMatchesPerfil,
  normalizeModoColor,
} from '../productos-servicios/modo-color-comercial';
import {
  consumoGm2DeCobertura,
  normalizarNivelCobertura,
  type NivelCobertura,
} from '../productos-servicios/cobertura-toner';
import { seleccionarMenorCapacidadQueCumpla } from './seleccion-capacidad';
import {
  agregarContextoComponentesVinculados,
  consolidarEtapasCompuestas,
} from './etapas-compuestas';
import {
  areaImpresaTrabajoDesdeNestingM2,
  desglosarMermaOperativa,
  porcentajeMermaOperativaImpresion,
} from './merma-operativa';

export function aplicarMermaAdicional(
  cantidad: number,
  porcentaje: unknown,
): number {
  const merma = Number(porcentaje ?? 0);
  return Number.isFinite(merma) && merma > 0
    ? cantidad * (1 + merma / 100)
    : cantidad;
}
import { indicePerfilUnicoPorOperacion } from './seleccion-perfil-operacion';
import {
  modoTiempoEfectivo,
  runMinPorProductividad,
} from './productividad-tiempo';
import {
  calcularPerimetroPiezasM,
  congelarMedidaVisible,
} from './job-context-metrics';
import {
  camposExpuestosAlComercial,
  familiaSinConsumiblesMaquina,
  magnitudTiempoDefaultDeFamilia,
  perfilCompatibleConFamilia,
  slotIgnoraMultiplicadorCaras,
} from '../productos-servicios/pasos/familias';
import { resolverArrastreOpcionales } from './arrastre-opcionales';
import { paramsEfectivos } from './params-runtime';
import {
  adjuntarCacheVectorial,
  GeometriaVectorialCacheService,
  nestingVectorialFueReutilizado,
} from './geometria-vectorial/geometria-vectorial-cache.service';
import {
  analizarSvgFabricacion,
  SvgFabricacionError,
} from './geometria-vectorial/svg-parser';
import { aplicarCapasAGeometria } from './geometria-vectorial/capas-vectoriales';
import { MotorCotizacionError } from './motor-error';
import { jobContextCotizacionValido } from './cotizar.dto';
import { RecorridosVectorialesService } from '../recorridos-vectoriales/recorridos-vectoriales.service';
import { crearSvgPlacaDesdeNesting } from '../recorridos-vectoriales/nesting-svg';
import {
  agruparComponentesPorNivelCalculo,
  dependenciasCalculoComponente,
  proyectarEspecificacionesEfectivasComponente,
  resolverOcurrenciasCotizadasComponente,
  resolverOperacionesIncorporacion,
  resolverJobContextComponente,
} from '../productos-servicios/componentes-configuracion';
import { resolverPasoCompuesto } from '../productos-servicios/pasos-compuestos';
import {
  catalogoSalidasPublicasComposicion,
  extraerSalidasPublicasComposicion,
} from '../productos-servicios/composicion-outputs';
import {
  asignarCostosPricingCompuesto,
  leerPoliticaPricingComponente,
} from '../productos-servicios/precio/pricing-compuesto';

const MOTOR_CONTRACT_VERSION = 'motor-universal-v6';

function hashCotizacionInput(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

function textoPrimitivo(value: unknown): string {
  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return String(value);
  }
  return '';
}

function descuentoCotizacionValido(value: unknown): boolean {
  if (value == null) return true;
  if (typeof value !== 'object' || Array.isArray(value)) return false;
  const descuento = value as Record<string, unknown>;
  if (descuento.tipo !== 'PORCENTAJE' && descuento.tipo !== 'MONTO') {
    return false;
  }
  if (
    typeof descuento.valor !== 'number' ||
    !Number.isFinite(descuento.valor) ||
    descuento.valor < 0
  ) {
    return false;
  }
  return descuento.tipo !== 'PORCENTAJE' || descuento.valor <= 100;
}
import { regionalDelTenant } from '../common/regional';
import {
  aplicarMutacionPre,
  calcularMetrosLinealesUnion,
} from './modificaciones-pre';
import { declaraEfectoDemasia, leerEfectoDemasia } from './efectos-paso';
import { calcularBarrasNecesarias } from './estructura-bastidor';
import { runDerivador } from './derivadores';
import { seleccionarTubosLed } from './iluminacion-tubos-led';
import {
  derivacionesDelJobContext,
  type ResultadoDerivador,
} from './derivadores/tipos';

const MODO_SIN_IMPRESION = 'SIN_IMPRESION';

/**
 * Sub-fase 3 — shapes del config embebido de un paso extra. Espejan el draft
 * que envía el editor (mismos campos que UpsertSlotMaterialDto / cargo de paso),
 * guardando sólo ids: el motor hidrata variantes/catálogos en cotización.
 */
interface PasoExtraSlotJson {
  slotCodigo: string;
  slotNombre?: string | null;
  slotRol?: string | null;
  modoSeleccion: string;
  heredaDeRutaPasoId?: string | null;
  heredaDeSlotCodigo?: string | null;
  criterioMotorAuto?: string | null;
  politicaStock?: string;
  criterioInputCampo?: string | null;
  criterioMaterialCampo?: string | null;
  criterioFiltroCampo?: string | null;
  materialVarianteId?: string | null;
  candidatos?: Array<{
    materiaPrimaId: string;
    defaultVarianteId?: string | null;
    orden?: number;
    varianteIds?: string[];
    todasLasVariantes?: boolean;
  }>;
  formula?: string;
  cantidadFactor?: number | string | null;
  mermaAdicionalPct?: number | string | null;
  cantidadBase?: string | null;
  fuenteMedida?: string | null;
  aplicaMultiCaras?: boolean;
}

interface PasoExtraCargoJson {
  cargoDirectoCatalogoId: string;
  nivelCodigo?: string | null;
  modoActivacion: string;
  condicionActivacionJson?: unknown;
  configOverrideJson?: unknown;
  aplicaMargenOverride?: boolean | null;
}

interface PasoExtraCandidataJson {
  maquinaId: string;
  perfilDefaultId?: string | null;
  perfilDefaultPorModo?: Record<string, string> | null;
  modoColorAllowedModes?: string[];
  esPreferida?: boolean;
  orden?: number;
}

type MinimoComercialBase = 'cantidad_comercial' | 'pliegos_impresos';

type MinimoComercialContext = {
  base: MinimoComercialBase;
  cantidadReal: number;
  unidadLabel: string;
  error?: ErrorMotor;
};

/**
 * G-M9 — Resuelve la unidad efectiva de un material consumido. Cuando la
 * fórmula del slot tiene dimensión implícita (`por_m2`, `por_metro_lineal`),
 * la unidad del consumo es esa dimensión. Para el resto (`fijo`, `por_pieza`,
 * `por_unidad_productiva`), se hereda la unidad de stock de la materia prima
 * (PLIEGO, ROLLO, METRO_LINEAL, UNIDAD, KG, M2, etc.) en minúsculas para
 * presentación humana. Si no hay info, fallback `'unidad'` para no romper.
 */
function unidadEfectivaDeFormula(
  formula: string,
  unidadStock: string | null | undefined,
): string {
  switch (formula) {
    case 'por_m2':
      return 'm2';
    case 'por_metro_lineal':
      return 'm_lineales';
    case 'por_pieza':
    case 'por_unidad_productiva':
    case 'fijo':
      return unidadStock ? unidadStock.toLowerCase() : 'unidad';
    default:
      return unidadStock ? unidadStock.toLowerCase() : 'unidad';
  }
}

/** Marca interna del JobContext duplicado por caras (ver
 *  duplicarJobContextPorCaras): las cantidades del contexto son PASADAS,
 *  no unidades físicas. */
const KEY_CARAS_DUPLICADAS = '__carasDuplicadas';

function isNestingCostingStrategy(value: string): value is CostingStrategyKind {
  // 'simple' ("materia prima completa") también es una estrategia de nesting:
  // unidades enteras que tocó el trabajo. Antes se salteaba y el costo caía a
  // la fórmula del slot — en montaje eso contaba PIEZAS y un cartel de 2
  // hojas cobraba 1.
  return (
    value === 'simple' ||
    value === 'm2-exact' ||
    value === 'consumed-length' ||
    value === 'plate-segments'
  );
}

type UnidadConvertible = {
  familia: 'masa' | 'volumen' | 'lineal' | 'area' | 'unidad';
  factorBase: number;
};

const UNIDADES_CONVERTIBLES: Record<string, UnidadConvertible> = {
  GRAMO: { familia: 'masa', factorBase: 1 },
  KG: { familia: 'masa', factorBase: 1000 },
  ML: { familia: 'volumen', factorBase: 1 },
  LITRO: { familia: 'volumen', factorBase: 1000 },
  METRO_LINEAL: { familia: 'lineal', factorBase: 1 },
  M2: { familia: 'area', factorBase: 1 },
  UNIDAD: { familia: 'unidad', factorBase: 1 },
  PIEZA: { familia: 'unidad', factorBase: 1 },
  HOJA: { familia: 'unidad', factorBase: 1 },
  PLACA: { familia: 'unidad', factorBase: 1 },
  PLIEGO: { familia: 'unidad', factorBase: 1 },
  PAGINA: { familia: 'unidad', factorBase: 1 },
  A4_EQUIV: { familia: 'unidad', factorBase: 1 },
};

function normalizarUnidad(value: string | null | undefined): string | null {
  if (!value) return null;
  const normalized = value
    .trim()
    .toUpperCase()
    .replaceAll('-', '_')
    .replaceAll(' ', '_');
  const aliases: Record<string, string> = {
    G: 'GRAMO',
    GR: 'GRAMO',
    GRAM: 'GRAMO',
    GRAMOS: 'GRAMO',
    KILO: 'KG',
    KILOS: 'KG',
    L: 'LITRO',
    LITROS: 'LITRO',
    MILILITRO: 'ML',
    MILILITROS: 'ML',
    M_LINEAL: 'METRO_LINEAL',
    M_LINEALES: 'METRO_LINEAL',
    METROS_LINEALES: 'METRO_LINEAL',
    METRO_CUADRADO: 'M2',
    METROS_CUADRADOS: 'M2',
    PAGINAS: 'PAGINA',
  };
  return aliases[normalized] ?? normalized;
}

function precioPorUnidadDeConsumo(
  precioReferencia: number,
  unidadStock: string | null | undefined,
  unidadConsumo: string | null | undefined,
  rendimientoEstimado: number | null | undefined,
  contextoUnidades?: MaterialUnitContext,
): number {
  if (contextoUnidades && unidadStock && unidadConsumo) {
    const conversion = materialUnitConversion(
      contextoUnidades,
      unidadStock,
      unidadConsumo,
    );
    if (conversion.ok) return precioReferencia / conversion.factor;
  }
  const stock = normalizarUnidad(unidadStock);
  const consumo = normalizarUnidad(unidadConsumo);
  const stockConv = stock ? UNIDADES_CONVERTIBLES[stock] : undefined;
  const consumoConv = consumo ? UNIDADES_CONVERTIBLES[consumo] : undefined;

  if (
    stockConv &&
    consumoConv &&
    stockConv.familia === consumoConv.familia &&
    (stockConv.familia !== 'unidad' || stock === consumo)
  ) {
    return (precioReferencia / stockConv.factorBase) * consumoConv.factorBase;
  }

  const rendimiento = Number(rendimientoEstimado ?? 0);
  if (Number.isFinite(rendimiento) && rendimiento > 0) {
    return precioReferencia / rendimiento;
  }

  return precioReferencia;
}

function readPositiveNumber(
  attrs: Record<string, unknown> | null | undefined,
  keys: string[],
): number {
  if (!attrs) return 0;
  for (const key of keys) {
    const value = Number(attrs[key]);
    if (Number.isFinite(value) && value > 0) return value;
  }
  return 0;
}

function getRolloAnchoMm(attrs: Record<string, unknown> | null | undefined) {
  const anchoMm = readPositiveNumber(attrs, ['anchoMm', 'widthMm']);
  if (anchoMm > 0) return anchoMm;
  const anchoM = readPositiveNumber(attrs, ['ancho', 'widthM']);
  return anchoM > 0 ? anchoM * 1000 : 0;
}

function getRolloLargoMm(attrs: Record<string, unknown> | null | undefined) {
  const largoMm = readPositiveNumber(attrs, [
    'largoRolloMm',
    'largoMm',
    'altoMm',
    'heightMm',
  ]);
  if (largoMm > 0) return largoMm;
  const largoM = readPositiveNumber(attrs, ['largoRolloM', 'largo', 'heightM']);
  return largoM > 0 ? largoM * 1000 : 0;
}

function precioMaterialPorUnidadDeConsumo(
  precioReferencia: number,
  unidadStock: string | null | undefined,
  unidadConsumo: string | null | undefined,
  attrs: Record<string, unknown> | null | undefined,
  templateId?: string | null,
  contextoUnidades?: MaterialUnitContext,
): number {
  if (unidadStock && unidadConsumo) {
    const conversion = materialUnitConversion(
      contextoUnidades ?? {
        unidadStock,
        unidadCompra: unidadStock,
        templateId,
        atributos: attrs,
      },
      unidadStock,
      unidadConsumo,
    );
    if (conversion.ok) return precioReferencia / conversion.factor;
    if (contextoUnidades) return Number.NaN;
  }
  const stock = normalizarUnidad(unidadStock);
  const consumo = normalizarUnidad(unidadConsumo);
  const precioConvertido = precioPorUnidadDeConsumo(
    precioReferencia,
    unidadStock,
    unidadConsumo,
    null,
  );
  if (precioConvertido !== precioReferencia) return precioConvertido;

  const anchoMm = getRolloAnchoMm(attrs);
  const largoMm = getRolloLargoMm(attrs);
  const anchoM = anchoMm > 0 ? anchoMm / 1000 : 0;
  const largoM = largoMm > 0 ? largoMm / 1000 : 0;

  if (stock === 'ROLLO' && consumo === 'METRO_LINEAL' && largoM > 0) {
    return precioReferencia / largoM;
  }
  if (stock === 'ROLLO' && consumo === 'M2' && anchoM > 0 && largoM > 0) {
    return precioReferencia / (anchoM * largoM);
  }
  if (stock === 'METRO_LINEAL' && consumo === 'M2' && anchoM > 0) {
    return precioReferencia / anchoM;
  }
  if (stock === 'M2' && consumo === 'METRO_LINEAL' && anchoM > 0) {
    return precioReferencia * anchoM;
  }

  return precioReferencia;
}

/**
 * G-M2 — output canónico que hereda por default cuando `mecanismoCantidad =
 * HEREDAR_DEL_OUTPUT_CANONICO` y no se especificó `campoOutput`. La familia
 * lo DECLARA (`outputHeredadoDefault`); antes era un switch por código.
 * [Etapa F3]
 */
function defaultOutputParaHeredar(familiaCodigo: string): string | null {
  return resolverFamilia(familiaCodigo)?.outputHeredadoDefault ?? null;
}

/**
 * Motor Universal por Pasos.
 *
 * MVP de F.2 — implementa el bucle base + sub-tareas básicas:
 * - Cargar producto + ruta seleccionada del DB
 * - Iterar pasos en orden
 * - Por cada paso: D.1 activación → D.4 tiempo simple → D.5 materiales HARDCODED
 *   → costos
 * - Acumular trazabilidad
 * - Devolver costo total + trazabilidad + errores
 *
 * Sub-fases CUBIERTAS (auditoría 2026-04-25 + G-M3 + G-M1 + G-M2):
 * - F.2.1 bucle a-i, F.2.2 JsonLogic CONDICIONAL, F.2.3 mecanismos cantidad
 *   (DIRECT, CONVERSION, HEREDAR_DEL_OUTPUT_CANONICO real (G-M2),
 *   CALCULADO_POR_PASO con nesting real (G-M1)),
 * - F.2.4 selección perfil heurística (doble/simple), F.2.5 materiales (3 modos
 *   × 3 criterios), F.2.6 multiplicadores, F.2.7 cargos directos a nivel
 *   COTIZACIÓN y a nivel PASO (G-M3), F.2.8 validaciones D.7 (5/5 tipos —
 *   EXISTS_OUTPUT real con G-M2/G-M4), F.2.9 outputs canónicos al jobContext
 *   con look-ahead pre_prensa (G-M2), F.2.10 tarifas reales del centro de
 *   costo, F.2.11 snapshot CotizacionItem, F.2.12 Tab Precio integration,
 *   F.2.13 nesting (shelf-rollo + grid-2d-single, G-M1).
 *
 * Pendientes (ver `docs/motor-por-pasos-analisis/auditoria-gaps-2026-04-25.md`):
 * - G-M6: sub-productos / SELECTOR (DAG).
 * - G-M7/M8: nesting MAYOR_APROVECHAMIENTO real con cada candidato + perfil
 *   con regla declarativa.
 */
@Injectable()
export class MotorUniversalService {
  private readonly logger = new Logger(MotorUniversalService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly aplicarPrecio: AplicarPrecioService,
    private readonly preciosEspecialesClientes: PreciosEspecialesClientesService,
    private readonly geometriaCache: GeometriaVectorialCacheService = new GeometriaVectorialCacheService(),
    private readonly recorridosVectoriales: RecorridosVectorialesService = new RecorridosVectorialesService(),
    @Optional()
    private readonly recetasProducto?: RecetasProductoService,
    @Optional()
    private readonly analisisVectorialAsync?: AnalisisVectorialAsyncService,
    @Optional() private readonly tipoCambio?: TipoCambioService,
    private readonly capacidadesPlan: CapacidadesEmpresaService = new CapacidadesEmpresaService(
      prisma,
    ),
  ) {}

  private opcionesNesting(tenantId: string): NestingDispatchOpts {
    return {
      exigirNestingIrregular: () => this.capacidadesPlan.exigir(tenantId, 'nesting_irregular'),
      loadPrintSheetMaterial: (varianteId) =>
        this.cargarPrintSheetMaterial(tenantId, varianteId),
      ...(this.analisisVectorialAsync
        ? {
            resolveIrregularNesting: async ({
              fuente,
              parametros,
              problema,
              coleccion,
            }) =>
              // Una interpretación guardada incluye hendido, medio corte y
              // procedencia que no están en el SVG de la silueta. Enviamos el
              // problema completo al worker para conservar esos recorridos.
              coleccion || fuente.schemaVersion === 2
                ? this.analisisVectorialAsync!.resolverProblemaParaCotizacion({
                    tenantId,
                    problema,
                  })
                : this.analisisVectorialAsync!.resolverParaCotizacion({
                    tenantId,
                    dto: {
                      svg: fuente.svg,
                      nombreArchivo: fuente.nombreArchivo,
                      anchoFinalMm: fuente.anchoFinalMm,
                      altoFinalMm: fuente.altoFinalMm,
                      configuracionCapas: fuente.configuracionCapas,
                      ...parametros,
                    },
                  }),
          }
        : {}),
    };
  }

  private async generarRecorridoCorteCotizacion(
    paso: PasoCargado,
    nesting: NestingDispatchResult,
  ): Promise<NonNullable<PasoEjecutado['recorridoCorte']>> {
    const profile = paso.perfil;
    const machine = paso.maquina;
    if (
      !profile?.productivityValue ||
      String(profile.productivityUnit).toUpperCase() !== 'MM_MIN'
    ) {
      throw new Error(
        'El corte con hilo caliente necesita una velocidad de máquina en mm/min.',
      );
    }
    const params = machine?.parametrosTecnicosJson ?? {};
    if (params.postprocesadorRecorrido !== 'HOTWIRE_TAP_V1') {
      throw new Error(
        'La máquina de hilo caliente no tiene configurado el postprocesador TAP.',
      );
    }
    const sheets = nesting.substrates.filter(
      (
        substrate,
      ): substrate is Extract<
        NestingDispatchResult['substrates'][number],
        { kind: 'sheet' }
      > => substrate.kind === 'sheet',
    );
    const machineWidth =
      Number(machine?.anchoUtil) ||
      Math.max(...sheets.map((sheet) => sheet.widthMm));
    // `largoUtil` todavía no forma parte del snapshot liviano de PasoCargado;
    // la altura física se valida nuevamente contra la máquina persistida al
    // preparar la OT. Para cotización usamos como mínimo la placa calculada.
    const machineHeight = Math.max(...sheets.map((sheet) => sheet.heightMm));
    const result: NonNullable<PasoEjecutado['recorridoCorte']> = [];
    for (let plateIndex = 0; plateIndex < sheets.length; plateIndex += 1) {
      const svg = crearSvgPlacaDesdeNesting(
        nesting as Parameters<typeof crearSvgPlacaDesdeNesting>[0],
        plateIndex,
      );
      const job = await this.recorridosVectoriales.generar({
        modo: 'CORTE',
        svg,
        nombreFuente: `cotizacion-placa-${plateIndex + 1}.svg`,
        perfil: {
          id: profile.id,
          nombre: `${machine?.nombre ?? 'Cortadora'} · ${profile.nombre}`,
          postprocesador: 'HOTWIRE_TAP_V1',
          anchoUtilMm: machineWidth,
          altoUtilMm: machineHeight,
          velocidadMmMin: profile.productivityValue,
          decimales: this.numeroEnteroSeguro(params.decimalesTap, 6),
          entradaMm: this.numeroNoNegativo(params.entradaMm, 8),
          origen:
            params.origenMaquina === 'bottom-right' ||
            params.origenMaquina === 'top-left' ||
            params.origenMaquina === 'top-right'
              ? params.origenMaquina
              : 'bottom-left',
          estrategiaOrigen:
            params.estrategiaOrigen === 'plate-corner'
              ? 'plate-corner'
              : 'geometry-bounds',
          strictBounds: true,
        },
      });
      result.push({
        placaIndice: plateIndex,
        longitudTotalMm: job.metricas.longitudTotalMm,
        tiempoEstimadoSeg: job.metricas.tiempoEstimadoSeg,
        cantidadConexiones: job.metricas.cantidadConexiones,
        velocidadMmMin: profile.productivityValue,
        engineVersion: job.engine.version,
        postprocesador: job.postprocesador,
      });
    }
    return result;
  }

  private numeroNoNegativo(value: unknown, fallback: number) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : fallback;
  }

  private numeroEnteroSeguro(value: unknown, fallback: number) {
    return Math.trunc(this.numeroNoNegativo(value, fallback));
  }

  /**
   * Params del paso con los campos que el modelador dejó ABIERTOS pisados por
   * lo que eligió el comercial. Ver `params-runtime.ts`.
   */
  private paramsEfectivosDelPaso(
    paso: {
      configPasoId: string;
      paramsPasoJson?: unknown;
      familiaCodigo?: string;
    },
    jobContext: JobContext,
  ): Record<string, unknown> {
    return paramsEfectivos(
      paso.paramsPasoJson,
      jobContext.configPasoRuntime?.[paso.configPasoId],
      // Campos expuestos POR DISEÑO de la familia (`expuestoAlComercial` en
      // su schema): el comercial los pisa sin que el modelador los abra.
      camposExpuestosAlComercial(paso.familiaCodigo ?? ''),
    );
  }

  private valueToMessage(value: unknown) {
    if (value === null || value === undefined) {
      return '?';
    }
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      typeof value === 'bigint'
    ) {
      return String(value);
    }
    return JSON.stringify(value);
  }

  get usaTipoCambio(): boolean {
    return Boolean(this.tipoCambio);
  }

  /** Extiende la misma captura a todos los segmentos de Centro de copiado. */
  async conTipoCambio<T>(
    tenantId: string,
    id: string | undefined,
    accion: () => Promise<T>,
  ): Promise<T> {
    const actual = monedaCotizacionContext.getStore();
    if (actual) {
      if (actual.tenantId !== tenantId || (id && id !== actual.cambio.id))
        throw new BadRequestException(
          'El tipo de cambio no coincide con el del documento.',
        );
      return accion();
    }
    if (!this.tipoCambio) return accion();
    const cambio = id
      ? await this.tipoCambio.obtenerParaCotizar(tenantId, id)
      : await this.tipoCambio.crear(tenantId, null);
    return monedaCotizacionContext.run(
      { tenantId, cambio, materiales: new Map() },
      accion,
    );
  }

  async cotizar(
    input: CotizarInput,
    opciones?: Parameters<MotorUniversalService['cotizarInterno']>[1],
  ): Promise<CotizarOutput> {
    const actual = contextoStockCotizacion.getStore();
    if (
      actual &&
      opciones?.componentesCamino &&
      actual.tenantId === input.tenantId
    ) {
      actual.componentes++;
      try {
        return await this.cotizarInterno(input, opciones);
      } finally {
        actual.componentes--;
      }
    }
    const stock = new DisponibilidadCotizacion(
      this.prisma,
      input.tenantId,
      input.contextoMateriales,
      input.ordenTrabajoId,
      await inicioSinStock(this.prisma, input.tenantId, input.ordenTrabajoId),
    );
    return contextoStockCotizacion.run(stock, async () => {
      const resultado = await this.cotizarInterno(input, opciones);
      if (resultado.exitoso && resultado.cotizacion) {
        const errores = await stock.validar(resultado.cotizacion);
        resultado.errores = resultado.errores.filter(
          (e) => e.codigo !== 'material_auto_requiere_reposicion',
        );
        resultado.errores.push(...errores);
        if (errores.some((e) => e.severidad === 'ERROR'))
          return {
            exitoso: false,
            errores: resultado.errores,
            metadata: resultado.metadata,
          };
      }
      return resultado;
    });
  }

  private async cotizarInterno(
    input: CotizarInput,
    opciones?: {
      /** Sólo llamadas internas del motor; no forma parte del DTO público. */
      calculoInterno?: boolean;
      omitirPrecioReferenciaMinimo?: boolean;
      componentesCamino?: string[];
      recetaPrecargada?: Awaited<
        ReturnType<RecetasProductoService['resolverPublicadaParaCotizar']>
      >;
      /**
       * Producto ya cargado por el caller (mismo tenant/producto/ruta), para
       * evitar recargar el "include gigante" cuando cotizar-y-guardar ya lo
       * tiene en memoria.
       */
      productoPrecargado?: ProductoCargado;
    },
  ): Promise<CotizarOutput> {
    await this.capacidadesPlan.exigirTodas(input.tenantId, [
      'cotizacion',
      ...capacidadesJobCopiado(input.jobContext),
      ...(opciones?.calculoInterno
        ? []
        : capacidadesJobGeometria(input.jobContext)),
    ]);
    if (this.tipoCambio && !monedaCotizacionContext.getStore()) {
      const cambio = input.tipoCambioId
        ? await this.tipoCambio.obtenerParaCotizar(
            input.tenantId,
            input.tipoCambioId,
          )
        : await this.tipoCambio.resolver(input.tenantId, input.usuarioId);
      return monedaCotizacionContext.run(
        { tenantId: input.tenantId, cambio, materiales: new Map() },
        () => this.cotizarInterno(input, opciones),
      );
    }
    const contextoCambio = monedaCotizacionContext.getStore();
    if (
      contextoCambio &&
      (contextoCambio.tenantId !== input.tenantId ||
        (input.tipoCambioId && input.tipoCambioId !== contextoCambio.cambio.id))
    )
      throw new BadRequestException(
        'El contexto monetario no coincide con la cotización.',
      );
    const quoteRunId = randomUUID();
    const startedAt = Date.now();
    const errores: ErrorMotor[] = [];
    const fallar = (issues: ErrorMotor[]): CotizarOutput => {
      const durationMs = Date.now() - startedAt;
      this.logger.warn({
        event: 'motor_cotizacion_rechazada',
        quoteRunId,
        durationMs,
        tenantId: input.tenantId,
        productoId: input.productoId,
        errorCodes: issues.map((issue) => issue.codigo),
        motorVersion: MOTOR_CONTRACT_VERSION,
      });
      return {
        exitoso: false,
        errores: issues,
        metadata: {
          quoteRunId,
          motorVersion: MOTOR_CONTRACT_VERSION,
          durationMs,
        },
      };
    };

    if (!jobContextCotizacionValido(input.jobContext)) {
      return fallar([
        {
          codigo: 'job_context_invalido',
          severidad: 'ERROR',
          mensaje:
            'La cantidad, las medidas o algún valor de la cotización no son válidos.',
          sugerencia:
            'Usar cantidades enteras positivas, medidas mayores a cero y números finitos.',
        },
      ]);
    }
    if (input.periodo && !/^\d{4}-(0[1-9]|1[0-2])$/.test(input.periodo)) {
      return fallar([
        {
          codigo: 'periodo_tarifario_invalido',
          severidad: 'ERROR',
          mensaje: 'El período tarifario debe tener formato YYYY-MM.',
        },
      ]);
    }
    if (!descuentoCotizacionValido(input.descuento)) {
      return fallar([
        {
          codigo: 'descuento_invalido',
          severidad: 'ERROR',
          mensaje:
            'El descuento debe ser un monto no negativo o un porcentaje entre 0 y 100.',
        },
      ]);
    }

    // 1. INICIALIZACIÓN
    let producto: ProductoCargado;
    try {
      producto =
        opciones?.productoPrecargado ??
        (await this.cargarProductoYRuta(
          input.tenantId,
          input.productoId,
          input.rutaAlternativaId ?? null,
          input.jobContext,
        ));
    } catch (err) {
      if (err instanceof ForbiddenException) throw err;
      if (!(err instanceof MotorCotizacionError)) {
        this.logger.error(
          `Fallo inesperado cargando el producto ${input.productoId} para cotizar`,
          textoErrorLog(err),
        );
        throw err;
      }
      return fallar([err.toErrorMotor()]);
    }

    const recetaPublicada =
      opciones?.recetaPrecargada !== undefined
        ? opciones.recetaPrecargada
        : this.recetasProducto
          ? await this.recetasProducto.resolverPublicadaParaCotizar(
              input.tenantId,
              input.productoId,
              producto.rutaAlternativaId,
            )
          : null;

    // Fase 4.2.1: una etapa compuesta no se costea como un pseudopaso. Se
    // reemplaza en memoria por sus hijos reales, cargados desde el snapshot
    // publicado, para que atraviesen exactamente el mismo motor universal.
    if (recetaPublicada?.pasosCompuestos?.some((item) => item.version === 2)) {
      const internos = await this.cargarPasosInternosCompuestos(
        input.tenantId,
        recetaPublicada.snapshot,
      );
      const contenedores = new Set(
        recetaPublicada.pasosCompuestos
          .filter((item) => item.version === 2)
          .map((item) => item.nodoClave.replace(/^ruta:/, '')),
      );
      producto = {
        ...producto,
        pasos: [
          ...producto.pasos.filter(
            (item) => !contenedores.has(item.rutaPasoId),
          ),
          ...internos,
        ].sort(
          (a, b) =>
            a.rutaPasoOrden - b.rutaPasoOrden ||
            a.rutaPasoId.localeCompare(b.rutaPasoId),
        ),
      };
    }
    input.jobContext = await resolverFuentesProducto(this.prisma, input.tenantId,
      atributosDeRevision(recetaPublicada?.snapshot, producto.atributosComercialesJson), input.jobContext);
    // JobContext mutable (los pasos PRE pueden mutarlo) + defaults sensatos
    const jobContext: JobContext = {
      caras: 1, // simple faz por defecto (se sobrescribe con input)
      ...input.jobContext,
    };
    // Es un output interno entre pasos, nunca un input confiable del cliente.
    // La impresión lo volverá a publicar durante esta misma ejecución.
    delete jobContext.layout_produccion;
    if (
      Number(jobContext.placasVectorialesManuales) > 0 &&
      Number(jobContext.metrosCortePorPlacaVectorial) > 0
    ) {
      jobContext.piezaPerimetroTotalM =
        Number(jobContext.placasVectorialesManuales) *
        Number(jobContext.metrosCortePorPlacaVectorial);
    }
    let vectorCacheHit = false;
    // El navegador sólo captura la fuente. El servidor vuelve a derivar toda
    // la geometría para que perímetro, área y cantidad de piezas usados en el
    // precio no puedan ser adulterados desde el JobContext.
    if (jobContext.disenosVectoriales?.length) {
      const g = geometriaDeColeccion(jobContext);
      jobContext.geometriaVectorial = g;
      jobContext.piezas = g.piezas.map(p => ({cantidad: jobContext.cantidad * (p.cantidadPorUnidad ?? 1), anchoMm: p.anchoMm, altoMm: p.altoMm, perimetroMm: p.perimetroMm, sourcePieceId: p.id}));
      jobContext.medidaCustomMm = {anchoMm:g.anchoMm,altoMm:g.altoMm};
      jobContext.piezaAnchoMaxMm = g.anchoMm;
      jobContext.piezaAltoMaxMm = g.altoMm;
      jobContext.piezaAreaTotalM2 = g.areaTotalMm2 * jobContext.cantidad / 1000000;
      jobContext.piezaPerimetroTotalM = g.perimetroTotalMm * jobContext.cantidad / 1000;
    } else if (jobContext.disenoVectorialFuente) {
      try {
        const fuente = jobContext.disenoVectorialFuente;
        const cached =
          await this.geometriaCache.obtenerParaCotizacionCompartido({
            tenantId: input.tenantId,
            cacheKey: jobContext.disenoVectorialCacheKey,
            svg: fuente.svg,
            anchoFinalMm: fuente.anchoFinalMm,
            altoFinalMm: fuente.altoFinalMm,
            configuracionCapas: fuente.configuracionCapas,
          });
        const geometriaBase = cached
          ? cached.geometriaFabricacion
          : aplicarCapasAGeometria(
              analizarSvgFabricacion({
                svg: fuente.svg,
                anchoFinalMm: fuente.anchoFinalMm,
                altoFinalMm: fuente.altoFinalMm,
              }).geometria,
              fuente.configuracionCapas,
            );
        const geometria = adjuntarOperacionesGuardadas(geometriaBase, fuente);
        jobContext.piezaHendidoTotalM = (fuente.operaciones ?? []).filter(o => o.tipo === 'HENDIDO').reduce((s,o) => s + longitudOperacion(o),0) * jobContext.cantidad / 1000;
        if (geometria.piezas.length === 0) {
          throw new SvgFabricacionError(
            'El diseño no tiene piezas configuradas para cortar.',
            [
              {
                codigo: 'svg_sin_piezas_de_corte',
                mensaje:
                  'Marcá al menos un objeto como pieza o encastre antes de cotizar.',
                severidad: 'ERROR',
              },
            ],
          );
        }
        if (cached) {
          adjuntarCacheVectorial(jobContext, cached);
        }
        jobContext.geometriaVectorial = geometria;
        jobContext.piezas = geometria.piezas.map((pieza) => ({
          cantidad: jobContext.cantidad,
          anchoMm: pieza.anchoMm,
          altoMm: pieza.altoMm,
          perimetroMm: pieza.perimetroMm,
          sourcePieceId: pieza.id,
        }));
        jobContext.medidaCustomMm = {
          anchoMm: geometria.anchoMm,
          altoMm: geometria.altoMm,
        };
        jobContext.piezaAnchoMaxMm = Math.max(
          ...geometria.piezas.map((pieza) => pieza.anchoMm),
        );
        jobContext.piezaAltoMaxMm = Math.max(
          ...geometria.piezas.map((pieza) => pieza.altoMm),
        );
        jobContext.piezaAreaTotalM2 =
          (geometria.areaTotalMm2 * jobContext.cantidad) / 1_000_000;
        jobContext.piezaPerimetroTotalM =
          (geometria.perimetroTotalMm * jobContext.cantidad) / 1_000;
      } catch (error) {
        if (error instanceof SvgFabricacionError) {
          return fallar([
            {
              codigo: error.diagnosticos[0]?.codigo ?? 'svg_invalido',
              severidad: 'ERROR',
              mensaje: error.message,
              sugerencia:
                'Corregí el archivo vectorial y volvé a calcular la cotización.',
            },
          ]);
        }
        throw error;
      }
    }
    // Cobertura de tóner: es un default POR PASO (paramsPasoJson.coberturaDefault),
    // no del producto — lo resuelve resolverCoberturaComercial. Ver
    // docs/cobertura-toner-por-nivel-diseno.md.

    // G-M2 — Si el producto declara `medidaDefault` (FIJA, COMERCIAL_ELIGE o
    // MIXTA) y el comercial NO cargó `piezas[]` ni `medidaCustomMm`,
    // sintetizamos `medidaCustomMm` para que el dispatcher de nesting
    // (pre_prensa look-ahead) tenga una pieza válida con la que correr el
    // grid 2D. Esto preserva el contrato: cuando el modelador declara medidas
    // fijas en el producto, el comercial no necesita repetirlas al cotizar.
    if (
      !jobContext.piezas &&
      !jobContext.medidaCustomMm &&
      producto.medidaDefaultAnchoMm &&
      producto.medidaDefaultAltoMm
    ) {
      jobContext.medidaCustomMm = {
        anchoMm: producto.medidaDefaultAnchoMm,
        altoMm: producto.medidaDefaultAltoMm,
      };
    }
    if (!jobContext.piezas && jobContext.medidaCustomMm) {
      jobContext.piezas = [
        {
          cantidad: Number(jobContext.cantidad ?? 0),
          anchoMm: jobContext.medidaCustomMm.anchoMm,
          altoMm: jobContext.medidaCustomMm.altoMm,
        },
      ];
    }
    if (
      (producto.dimensionesRequeridas ?? ['ANCHO', 'ALTO']).includes(
        'PROFUNDIDAD',
      ) &&
      !this.numeroPositivo(jobContext.profundidadMm)
    ) {
      if (producto.medidaDefaultProfundidadMm) {
        jobContext.profundidadMm = producto.medidaDefaultProfundidadMm;
      } else {
        return fallar([
          {
            codigo: 'profundidad_producto_requerida',
            severidad: 'ERROR',
            mensaje:
              'Este producto es 3D y necesita una profundidad para cotizarse.',
            sugerencia:
              'Ingresá la profundidad definida por el contrato comercial del producto.',
          },
        ]);
      }
    }
    // Congelar la medida VISIBLE antes de que ningún paso PRE la mute. Los
    // pasos que miden sobre el borde terminado (soldadura de bolsillo,
    // colocación de ojales) leen de acá; `piezas[]`/`medidaCustomMm` describen
    // el material y sí crecen con la demasía.
    // Ver docs/modificaciones-fisicas-lona-diseno.md §3.
    congelarMedidaVisible(jobContext);

    errores.push(
      ...this.validarSeleccionesExplicitas(producto.pasos, jobContext),
    );
    if (errores.some((error) => error.severidad === 'ERROR')) {
      return fallar(errores);
    }

    await this.enriquecerJobContextConGramajePrincipal(
      input.tenantId,
      producto,
      jobContext,
    );
    this.enriquecerJobContextConTecnologias(producto.pasos, jobContext);

    // 1b. Cargar tarifas horarias publicadas para el período (F.2.10)
    // Incluye los centros de las máquinas candidatas M-2: si el comercial
    // elige una candidata cuyo centro difiere del de la M-1, la tarifa de
    // ese centro también tiene que estar en el mapa (G-F2).
    const periodo = input.periodo ?? this.getPeriodoActual();
    const centroIds = Array.from(
      new Set(
        producto.pasos
          .flatMap((p) => [
            this.resolveCentroCostoPaso(p).id,
            ...(p.maquinasCandidatas ?? []).map(
              (mc) => mc.maquina?.centroCostoPrincipalId ?? null,
            ),
            // Los bloques de tiempo extra pueden tarifarse en OTRO centro
            // (el traslado en Instalación, el paso en Taller). Sin esto el
            // bloque saldría a tarifa 0 y nadie se enteraría.
            ...centrosDeTiemposExtra(p.paramsPasoJson),
          ])
          .filter((id): id is string => Boolean(id)),
      ),
    );
    const tarifasMap = await loadTarifasHorarias(this.prisma as never, {
      tenantId: input.tenantId,
      periodo,
      centroCostoIds: centroIds,
    });

    // 1c. ARRASTRE ENTRE OPCIONALES — un paso puede exigir que otros se
    // ejecuten (ojales requiere el refuerzo perimetral). Va ANTES del bucle
    // porque la dependencia apunta hacia atrás en la ruta: cuando el motor
    // llega a los ojales, el refuerzo ya pasó.
    // Ver docs/modificaciones-fisicas-lona-diseno.md
    const arrastre = resolverArrastreOpcionales(
      producto.pasos.map((p) => ({
        rutaPasoId: p.rutaPasoId,
        configPasoId: p.configPasoId,
        nombreVisible: p.nombreVisible,
        familiaCodigo: p.familiaCodigo,
        modoActivacion: p.modoActivacion,
        requiereRutaPasoIds: p.requiereRutaPasoIds,
      })),
      jobContext.opcionalesActivados ?? {},
    );
    jobContext.opcionalesActivados = arrastre.opcionalesActivados;
    const arrastrePorConfigPasoId = new Map(
      arrastre.arrastres.map((a) => [a.configPasoId, a]),
    );
    for (const conflicto of arrastre.conflictos) {
      errores.push({
        codigo: 'dependencia_de_paso_no_resoluble',
        severidad: 'ERROR',
        rutaPasoId: conflicto.rutaPasoId,
        mensaje: `"${conflicto.requeridoPorNombre}" necesita otro paso que no se puede ejecutar: ${conflicto.motivo}.`,
        sugerencia:
          'Revisar la dependencia declarada en el paso, o habilitar el paso requerido en esta ruta.',
      });
    }

    // Estado efectivo de otros pasos: después del arrastre, antes de costear.
    // El snapshot se comparte con los contextos derivados y evita que el orden
    // de ejecución cambie la decisión (Preprensa puede preceder a Diseño).
    const estadosActivacion = resolverEstadosActivacion(
      producto.pasos,
      jobContext,
    );
    (jobContext as ContextoEstados)[ESTADOS_ACTIVACION] = estadosActivacion;
    for (const [configPasoId, estado] of estadosActivacion) {
      if (estado.error)
        errores.push({
          codigo: 'condicion_estado_paso_invalida',
          severidad: 'ERROR',
          rutaPasoId: producto.pasos.find(
            (p) => p.configPasoId === configPasoId,
          )?.rutaPasoId,
          mensaje: estado.error,
          sugerencia:
            'Revisar las condiciones de activación de los pasos de esta ruta.',
        });
    }

    // 1d. PRE-PASADA DE MEDIDAS — los pasos que declaran el EFECTO
    // `demasiaMedida` lo aplican ANTES del bucle, sin importar dónde estén en
    // la ruta. Así el modelador puede ordenar la ruta como se produce de
    // verdad (una lona se imprime y DESPUÉS se tensa) sin que la impresión
    // cotice sobre la medida chica.
    //
    // [F1 efectos] El gate ya NO pregunta por la familia: pregunta si ESTE
    // paso configuró el efecto. Así "Tensado de lona" —un trabajo real, con
    // su tiempo y sus tornillos— declara los 100 mm que necesita, en vez de
    // exigir un paso fantasma "Demasía de tensado" al lado.
    // docs/efectos-de-paso-diseno.md
    //
    // Sigue siendo seguro porque un paso con efecto no puede condicionar su
    // activación sobre outputs canónicos (`validacion-pre-pasada.ts`): acá
    // todavía no corrió nadie y ese dato no existe.
    const mutacionesPrePasada = new Map<string, MutacionAplicada>();
    for (const paso of producto.pasos.filter((item) => !item.contenedorClave)) {
      const paramsPaso = this.paramsEfectivosDelPaso(paso, jobContext);
      if (!declaraEfectoDemasia(paramsPaso)) continue;
      const activacion = this.evaluarActivacion(paso, jobContext);
      if (!activacion.activado) continue;

      const nombrePaso = paso.nombreVisible ?? paso.familiaCodigo;
      const efecto = leerEfectoDemasia(paramsPaso);
      if (!efecto) {
        // Corta la cotización a propósito: un PRE activo pero sin lados ni
        // demasía dejaría la medida de material sin agrandar y cobraría de
        // menos EN SILENCIO — justo lo que esta familia existe para evitar.
        errores.push({
          codigo: 'efecto_demasia_mal_configurado',
          severidad: 'ERROR',
          rutaPasoId: paso.rutaPasoId,
          rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          mensaje: `El paso "${nombrePaso}" no declara lados afectados ni demasía válida, así que no puede agrandar la medida de material.`,
          sugerencia:
            'Configurar en el paso los lados afectados (superior/inferior/izquierdo/derecho) y la demasía por lado en mm.',
        });
        continue;
      }
      const traza = aplicarMutacionPre(jobContext, efecto, {
        rutaPasoId: paso.rutaPasoId,
        nombrePaso,
      });
      if (traza) mutacionesPrePasada.set(paso.rutaPasoId, traza);
    }

    // 2. ITERAR PASOS EN ORDEN TOPOLÓGICO (orden simple por ahora)
    const pasosEjecutados: PasoEjecutado[] = [];
    /**
     * G-M2 — Outputs canónicos publicados por pasos anteriores. Cada paso
     * puede leer de aquí (HEREDAR_DEL_OUTPUT_CANONICO) y escribir lo suyo.
     * Se materializa también como flat keys en `jobContext` para que las
     * validaciones COMPARE/REQUIRES_INPUT puedan referenciarlos.
     */
    const outputsAcumulados = new Set<string>();
    const outputsAmbiguosAdvertidos = new Set<string>();
    // Derivadores geométricos: el cache por paso se crea en el JobContext
    // ANTES del bucle, así el duplicado por caras (shallow copy) comparte la
    // MISMA referencia y lo que un paso deriva adentro se ve acá afuera.
    derivacionesDelJobContext(jobContext);
    let huboErrorEnPasoAnterior = false;

    const pasosPrincipales = producto.pasos.filter(
      (item) => !item.contenedorClave,
    );
    const pasosInternosCompuestos = producto.pasos.filter((item) =>
      Boolean(item.contenedorClave),
    );

    for (let i = 0; i < pasosPrincipales.length; i++) {
      if (huboErrorEnPasoAnterior) {
        // Si un paso falló, no avanzamos a los siguientes (D.7 multi-error híbrido)
        break;
      }
      const paso = pasosPrincipales[i];

      const ejecucion = await this.ejecutarPaso(
        input.tenantId,
        paso,
        jobContext,
        errores,
        tarifasMap,
        periodo,
        outputsAcumulados,
        pasosPrincipales.slice(i + 1),
      );
      // Si el paso se encendió por arrastre, el comercial tiene que verlo: si
      // no, el precio sube sin explicación.
      const arrastrado = arrastrePorConfigPasoId.get(paso.configPasoId);
      if (arrastrado && ejecucion.activado) {
        ejecucion.activadoPorDependencia = {
          requeridoPorNombre: arrastrado.requeridoPorNombre,
        };
      }
      ejecucion.esOpcional = paso.modoActivacion === 'OPCIONAL';
      pasosEjecutados.push(ejecucion);

      // Si este paso generó errores, marcar para no seguir
      if (
        errores.some(
          (e) => e.rutaPasoId === paso.rutaPasoId && e.severidad === 'ERROR',
        )
      ) {
        huboErrorEnPasoAnterior = true;
        continue;
      }

      // G-M2 — Mergear outputs canónicos al jobContext mutado para que los
      // siguientes pasos puedan leerlos (HEREDAR_DEL_OUTPUT_CANONICO) o
      // validar su existencia (EXISTS_OUTPUT).
      if (ejecucion.outputsCanonicos) {
        for (const [key, value] of Object.entries(ejecucion.outputsCanonicos)) {
          if (value === null || value === undefined) continue;
          if (
            outputsAcumulados.has(key) &&
            !outputsAmbiguosAdvertidos.has(key)
          ) {
            outputsAmbiguosAdvertidos.add(key);
            errores.push({
              codigo: 'output_canonico_ambiguo',
              severidad: 'WARNING',
              mensaje: `Más de un paso publicó el output "${key}"; la compatibilidad legacy conserva el último valor.`,
              rutaPasoId: paso.rutaPasoId,
              rutaPasoOrden: paso.rutaPasoOrden,
              familiaCodigo: paso.familiaCodigo,
              contexto: { outputCanonico: key },
              sugerencia:
                'Configurar los consumidores con un origen explícito por paso y capacidad.',
            });
          }
          (jobContext as Record<string, unknown>)[key] = value;
          outputsAcumulados.add(key);
        }
      }

      // B.3.3 — Herencia explícita: además del merge flat (donde el último
      // emisor pisa al anterior), publicar las capacidades del paso
      // indexadas por rutaPasoId bajo una clave reservada, para que un
      // paso posterior pueda heredar "de ESTE paso" sin ambigüedad.
      if (ejecucion.capacidades?.length) {
        const ctx = jobContext as Record<string, unknown>;
        const porPaso = (ctx[KEY_CAPACIDADES_POR_PASO] ?? {}) as Record<
          string,
          CapacidadEmitida[]
        >;
        porPaso[paso.rutaPasoId] = ejecucion.capacidades;
        ctx[KEY_CAPACIDADES_POR_PASO] = porPaso;
      }

      // Sub-tarea (i) — la mutación YA se aplicó en la pre-pasada (va antes del
      // bucle para que el orden de la ruta pueda ser el orden real de
      // producción). Acá sólo se adjunta la traza para el desglose y la OT.
      // Ver docs/modificaciones-fisicas-lona-diseno.md §6.1.
      const trazaPre = mutacionesPrePasada.get(paso.rutaPasoId);
      if (trazaPre) ejecucion.mutacionAplicada = trazaPre;

      // Derivador geométrico — guard genérico anti-$0-silencioso: si la
      // familia declara un derivador y no pudo derivar (cajón doble sin
      // profundidad, módulo LED sin cobertura, ojales sin lados), la cantidad
      // saldría 0 y el paso cobraría $0 sin avisar. El diagnóstico lo declara
      // la familia; el andamiaje es uno solo.
      const derivadorDecl = resolverFamilia(paso.familiaCodigo)?.derivador;
      if (derivadorDecl && ejecucion.activado) {
        const derivacion =
          derivacionesDelJobContext(jobContext)[paso.configPasoId];
        if (!derivacion || derivacion.diagnostico) {
          errores.push({
            codigo: derivacion?.diagnostico?.codigo ?? derivadorDecl.codigoSinDatos ?? 'derivador_sin_datos',
            severidad: 'ERROR',
            rutaPasoId: paso.rutaPasoId,
            rutaPasoOrden: paso.rutaPasoOrden,
            familiaCodigo: paso.familiaCodigo,
            mensaje: derivacion?.diagnostico?.mensaje ?? `El paso "${ejecucion.nombreVisible ?? paso.familiaCodigo}" ${derivadorDecl.mensajeSinDatos}`,
            sugerencia: derivacion?.diagnostico?.sugerencia ?? derivadorDecl.sugerenciaSinDatos,
          });
        } else {
          // Traza para el visor de nesting (ojales): las posiciones salen del
          // motor para que el dibujo no pueda contradecir al cálculo.
          const layout = derivacion.traza?.ojalesLayout as
            | PasoEjecutado['ojalesLayout']
            | undefined;
          if (layout && layout.length > 0) {
            ejecucion.ojalesLayout = layout;
            ejecucion.ojalesConfig = derivacion.traza
              ?.ojalesConfig as PasoEjecutado['ojalesConfig'];
          }
        }
      }
    }

    // 3. SI HAY ERRORES, NO COMPONER COTIZACIÓN
    if (errores.some((error) => error.severidad === 'ERROR')) {
      return fallar(errores);
    }

    // 4. F.2.7 — Aplicar cargos directos a nivel COTIZACIÓN
    const subtotalSinCargosCotizacion = pasosEjecutados.reduce(
      (acc, p) => acc + p.costoTotal,
      0,
    );
    let cargosDirectosCotizacion = this.aplicarCargosCotizacion(
      producto.cargosDirectosCotizacion,
      jobContext,
      subtotalSinCargosCotizacion,
      errores,
    );
    if (errores.some((error) => error.severidad === 'ERROR')) {
      return fallar(errores);
    }

    // 5. COMPONER RESULTADO
    let tiempoTotal = pasosEjecutados.reduce(
      (acc, p) => acc + (p.tiempo?.costo ?? 0),
      0,
    );
    let materialesTotal = pasosEjecutados.reduce(
      (acc, p) =>
        acc + (p.materiales?.reduce((m, mat) => m + mat.costoTotal, 0) ?? 0),
      0,
    );
    // Los bloques de tiempo extra tienen bucket propio: se MUESTRAN junto a los
    // cargos (no son tiempo de trabajo) pero las métricas por centro de costo
    // los leen como lo que son, horas de un centro.
    // Ver docs/cargos-por-paso-analisis-y-plan.md §7.3.
    let tiempoExtraTotal = pasosEjecutados.reduce(
      (acc, p) =>
        acc + (p.tiempo?.tiemposExtra?.reduce((t, b) => t + b.costo, 0) ?? 0),
      0,
    );
    let cargosDirectosPasoTotal = pasosEjecutados.reduce(
      (acc, p) =>
        acc + (p.cargosDirectosPaso?.reduce((c, cd) => c + cd.monto, 0) ?? 0),
      0,
    );
    let cargosDirectosCotizacionTotal = cargosDirectosCotizacion.reduce(
      (acc, c) => acc + c.monto,
      0,
    );
    let cargosDirectosTotal =
      cargosDirectosPasoTotal + cargosDirectosCotizacionTotal;
    let cargosSinMargenTotal =
      pasosEjecutados.reduce(
        (acc, paso) =>
          acc +
          (paso.cargosDirectosPaso?.reduce(
            (subtotal, cargo) =>
              subtotal + (cargo.aplicaMargen ? 0 : cargo.monto),
            0,
          ) ?? 0),
        0,
      ) +
      cargosDirectosCotizacion.reduce(
        (acc, cargo) => acc + (cargo.aplicaMargen ? 0 : cargo.monto),
        0,
      );
    // Los pasos TERCERIZADOS aportan su costo directo; se suman aparte para no
    // perderlos ni duplicar el costo de los internos. Con "materiales propios"
    // el costoTotal del paso incluye los materiales del inventario — acá se
    // restan porque `materialesTotal` (arriba) ya los contó: este bucket es
    // SÓLO lo que cobra el proveedor.
    let tercerizadoTotal = pasosEjecutados.reduce(
      (acc, p) =>
        acc +
        (p.tercerizado
          ? p.costoTotal -
            (p.materiales?.reduce((m, mat) => m + mat.costoTotal, 0) ?? 0)
          : 0),
      0,
    );
    const componentesFabricados: ComponenteFabricadoCosteado[] = [];
    const outputsComponentes: Record<string, Record<string, unknown>> = {};
    let incorporacionComponentesTotal = 0;
    if (
      recetaPublicada &&
      (recetaPublicada.componentes.length || pasosInternosCompuestos.length)
    ) {
      const camino = opciones?.componentesCamino ?? [input.productoId];
      let componentesPorNivel: Array<typeof recetaPublicada.componentes>;
      try {
        componentesPorNivel = agruparComponentesPorNivelCalculo(
          recetaPublicada.componentes,
        );
      } catch (error) {
        return fallar([
          {
            codigo: 'dependencias_componentes_invalidas',
            severidad: 'ERROR',
            mensaje:
              error instanceof Error
                ? error.message
                : 'No se pudo resolver el orden de cálculo de los componentes.',
            sugerencia:
              'Revisar las fuentes de parámetros configuradas en la BOM.',
          },
        ]);
      }
      const componentesOrdenados = componentesPorNivel.flat();
      for (const componentesNivel of componentesPorNivel) {
        const tareasNivel: Array<{
          componente: (typeof recetaPublicada.componentes)[number];
          ocurrencia: ReturnType<
            typeof resolverOcurrenciasCotizadasComponente
          >[number];
          jobContextComponente: Record<string, unknown>;
          cantidadComponente: number;
        }> = [];

        // Sólo los niveles son secuenciales. Dentro de un nivel no hay
        // dependencias entre componentes, por lo que sus recetas y nestings
        // pueden ejecutarse en paralelo sin leer outputs incompletos.
        for (const componente of componentesNivel) {
          if (!componente.requerido) continue;
          if (camino.includes(componente.productoComponenteId)) {
            return fallar([
              {
                codigo: 'ciclo_componentes_fabricados',
                severidad: 'ERROR',
                mensaje: `La composición de "${componente.nombre}" forma un ciclo.`,
                sugerencia:
                  'Revisar la BOM publicada y quitar la referencia circular.',
              },
            ]);
          }

          let ocurrencias: ReturnType<
            typeof resolverOcurrenciasCotizadasComponente
          >;
          try {
            ocurrencias = resolverOcurrenciasCotizadasComponente({
              configuracion: componente.configuracionJson,
              contextoPadre: jobContext as unknown as Record<string, unknown>,
              codigoComponente: componente.codigo,
              nombreComponente: componente.nombre,
            });
          } catch (error) {
            return fallar([
              {
                codigo: 'ocurrencias_componente_invalidas',
                severidad: 'ERROR',
                mensaje:
                  error instanceof Error
                    ? error.message
                    : `No se pudieron interpretar las ocurrencias de "${componente.nombre}".`,
                sugerencia:
                  'Revisá los componentes agregados en la cotización.',
              },
            ]);
          }

          for (const ocurrencia of ocurrencias) {
            let jobContextComponente: Record<string, unknown>;
            try {
              jobContextComponente = resolverJobContextComponente({
                configuracion: componente.configuracionJson,
                contextoPadre: jobContext as unknown as Record<string, unknown>,
                codigoComponente: componente.codigo,
                cantidadLegacy: componente.cantidad,
                outputsComponentes,
                overrideCotizacion: ocurrencia.overrideCotizacion,
              });
            } catch (error) {
              return fallar([
                {
                  codigo: 'configuracion_componente_incompleta',
                  severidad: 'ERROR',
                  mensaje:
                    error instanceof Error
                      ? error.message
                      : `No se pudo configurar el componente "${ocurrencia.nombre}".`,
                  sugerencia:
                    'Completá los parámetros solicitados del componente antes de cotizar.',
                },
              ]);
            }
            const cantidadComponente = Number(jobContextComponente.cantidad);
            if (
              !Number.isFinite(cantidadComponente) ||
              cantidadComponente <= 0
            ) {
              return fallar([
                {
                  codigo: 'cantidad_componente_invalida',
                  severidad: 'ERROR',
                  mensaje: `La cantidad calculada de "${ocurrencia.nombre}" debe ser un número positivo.`,
                  contexto: {
                    cantidad: cantidadComponente,
                    unidad: componente.unidad,
                  },
                },
              ]);
            }
            tareasNivel.push({
              componente,
              ocurrencia,
              jobContextComponente,
              cantidadComponente,
            });
          }
        }

        const resultadosNivel = [];
        for (const tarea of tareasNivel) resultadosNivel.push({
            ...tarea,
            resultadoComponente: await this.cotizar(
              {
                tenantId: input.tenantId,
                productoId: tarea.componente.productoComponenteId,
                jobContext: tarea.jobContextComponente as never,
                periodo,
              },
              {
                calculoInterno: true,
                omitirPrecioReferenciaMinimo: true,
                componentesCamino: [
                  ...camino,
                  tarea.componente.productoComponenteId,
                ],
              },
            ),
          });

        for (const {
          componente,
          ocurrencia,
          jobContextComponente,
          cantidadComponente,
          resultadoComponente,
        } of resultadosNivel) {
          if (!resultadoComponente.exitoso || !resultadoComponente.cotizacion) {
            const detalle = resultadoComponente.errores.find(
              (error) => error.severidad === 'ERROR',
            );
            return fallar([
              {
                codigo: detalle?.codigo.startsWith('nesting_calculo_')
                  ? detalle.codigo
                  : 'componente_fabricado_no_cotizable',
                severidad: 'ERROR',
                mensaje: detalle?.mensaje
                  ? `No se pudo costear el componente fabricado "${ocurrencia.nombre}": ${detalle.mensaje}`
                  : `No se pudo costear el componente fabricado "${ocurrencia.nombre}".`,
                contexto: {
                  productoComponenteId: componente.productoComponenteId,
                  errores: resultadoComponente.errores,
                },
                sugerencia:
                  detalle?.sugerencia ??
                  'Corregir y publicar la configuración productiva del componente.',
              },
            ]);
          }
          const hija = resultadoComponente.cotizacion;
          if (!hija.receta) {
            return fallar([
              {
                codigo: 'componente_sin_receta_publicada',
                severidad: 'ERROR',
                mensaje: `El componente fabricado "${ocurrencia.nombre}" no tiene una receta publicada vigente.`,
              },
            ]);
          }
          const piezasComponente: unknown[] = Array.isArray(
            jobContextComponente.piezas,
          )
            ? (jobContextComponente.piezas as unknown[])
            : [];
          const cantidadPiezas = piezasComponente.length
            ? piezasComponente.reduce<number>((total, pieza) => {
                if (
                  !pieza ||
                  typeof pieza !== 'object' ||
                  Array.isArray(pieza)
                ) {
                  return total;
                }
                const cantidad = Number(
                  (pieza as Record<string, unknown>).cantidad,
                );
                return Number.isFinite(cantidad) ? total + cantidad : total;
              }, 0)
            : cantidadComponente;
          const unidadComponente =
            jobContextComponente.disenosVectoriales ||
            (jobContextComponente.piezas as JobContext['piezas'])?.some(
              (pieza) => pieza.cantidadPorUnidad != null,
            )
              ? 'conjunto'
              : componente.unidad;
          const outputsPublicos = {
            ...(hija.outputsComposicion ?? {}),
            cantidadEfectiva: cantidadComponente,
            cantidadPiezas,
            unidadCantidadEfectiva: unidadComponente,
            _componente: {
              codigo: ocurrencia.codigo,
              plantillaCodigo: componente.codigo,
              ocurrenciaId: ocurrencia.ocurrenciaId ?? null,
            },
          };
          outputsComponentes[ocurrencia.codigo] = outputsPublicos;
          componentesFabricados.push({
            productoId: componente.productoComponenteId,
            codigo: ocurrencia.codigo,
            plantillaCodigo: componente.codigo,
            ocurrenciaId: ocurrencia.ocurrenciaId,
            nombre: ocurrencia.nombre,
            politicaEjecucion: componente.politicaEjecucion,
            cantidad: cantidadComponente,
            unidad: unidadComponente,
            jobContext: jobContextComponente,
            especificacionesEfectivas:
              proyectarEspecificacionesEfectivasComponente({
                configuracion: componente.configuracionJson,
                jobContext: jobContextComponente,
              }),
            recetaRevisionId: hija.receta.revisionId,
            recetaVersion: hija.receta.version,
            recetaHuella: hija.receta.huella,
            costoUnitario: hija.costos.unitario,
            costoTotal: hija.costos.total,
            cantidadComercialPricing: hija.cantidadComercialPricing,
            unidadComercialPricing: hija.unidadComercialPricing,
            costoSinMargenTotal: hija.costos.cargosSinMargenTotal,
            pricing: leerPoliticaPricingComponente(
              componente.configuracionJson,
            ),
            nestingCompartido: leerExclusionNestingComponente(
              componente.configuracionJson,
            ),
            outputsPublicos,
            dependenciasCalculo: dependenciasCalculoComponente(
              componente.configuracionJson,
            ),
            nodosPredecesoresClaves: componente.nodosPredecesoresClaves,
            nodoIncorporacionClave: componente.nodoIncorporacionClave,
            grafoProduccion: hija.grafoProduccion,
            pasos: hija.pasos,
            componentes: hija.componentesFabricados,
            analisisNestingCompuesto: hija.analisisNestingCompuesto,
          });
        }
      }

      // Fase 4.2.2 — las operaciones internas usan el cálculo completo de un
      // paso, pero son privadas de la etapa. Se resuelven DESPUÉS de fabricar
      // los componentes y se consolidan antes de emitir la cotización/OT.
      // Sólo en este punto existen sus outputs públicos. El contexto mantiene
      // los datos del padre, publica todos los hijos bajo `componentes` y,
      // cuando el paso se vinculó a un único hijo, expone además sus outputs
      // en forma plana para reutilizar las reglas controladas del editor normal.
      const nombresEtapasCompuestas = new Map<string, string>();
      for (const etapa of recetaPublicada.pasosCompuestos ?? []) {
        nombresEtapasCompuestas.set(etapa.nodoClave, etapa.pasoNombre);
        nombresEtapasCompuestas.set(
          etapa.nodoClave.replace(/^ruta:/, ''),
          etapa.pasoNombre,
        );
      }

      for (const paso of pasosInternosCompuestos) {
        if (errores.some((error) => error.severidad === 'ERROR')) break;

        const codigosVinculados = paso.componentesCodigos ?? [];
        const componentesVinculados = componentesFabricados.filter(
          (componente) =>
            codigosVinculados.includes(
              componente.plantillaCodigo ?? componente.codigo,
            ),
        );
        if (
          codigosVinculados.length > 0 &&
          componentesVinculados.length === 0
        ) {
          continue;
        }
        const outputsVinculados =
          componentesVinculados.length === 1
            ? outputsComponentes[componentesVinculados[0].codigo]
            : undefined;
        const contextoAgregado = agregarContextoComponentesVinculados({
          contextoPadre: jobContext as unknown as Record<string, unknown>,
          componentes: componentesFabricados,
          codigosPlantilla: codigosVinculados,
        });
        const contextoPaso = {
          ...contextoAgregado,
          ...(outputsVinculados ?? {}),
          componentes: outputsComponentes,
        } as unknown as JobContext;
        derivacionesDelJobContext(contextoPaso);

        const paramsPaso = this.paramsEfectivosDelPaso(paso, contextoPaso);
        if (declaraEfectoDemasia(paramsPaso)) {
          const activacion = this.evaluarActivacion(paso, contextoPaso);
          if (activacion.activado) {
            const efecto = leerEfectoDemasia(paramsPaso);
            if (!efecto) {
              errores.push({
                codigo: 'efecto_demasia_mal_configurado',
                severidad: 'ERROR',
                rutaPasoId: paso.rutaPasoId,
                rutaPasoOrden: paso.rutaPasoOrden,
                familiaCodigo: paso.familiaCodigo,
                mensaje: `El paso "${paso.nombreVisible ?? paso.familiaCodigo}" no declara lados afectados ni demasía válida.`,
                sugerencia:
                  'Configurar los lados afectados y la demasía por lado en el paso interno.',
              });
              break;
            }
            const traza = aplicarMutacionPre(contextoPaso, efecto, {
              rutaPasoId: paso.rutaPasoId,
              nombrePaso: paso.nombreVisible ?? paso.familiaCodigo,
            });
            if (traza) mutacionesPrePasada.set(paso.rutaPasoId, traza);
          }
        }

        const ejecucion = await this.ejecutarPaso(
          input.tenantId,
          paso,
          contextoPaso,
          errores,
          tarifasMap,
          periodo,
          outputsAcumulados,
          pasosInternosCompuestos.slice(pasosInternosCompuestos.indexOf(paso) + 1)
            .filter(p => p.contenedorClave === paso.contenedorClave),
        );
        ejecucion.contenedorClave = paso.contenedorClave ?? null;
        ejecucion.contenedorNombre = paso.contenedorClave
          ? (nombresEtapasCompuestas.get(paso.contenedorClave) ?? null)
          : null;
        ejecucion.pasoInternoCodigo = paso.pasoInternoCodigo ?? null;
        ejecucion.componentesCodigos = paso.componentesCodigos ?? [];
        const arrastrado = arrastrePorConfigPasoId.get(paso.configPasoId);
        if (arrastrado && ejecucion.activado) {
          ejecucion.activadoPorDependencia = {
            requeridoPorNombre: arrastrado.requeridoPorNombre,
          };
        }
        const trazaPre = mutacionesPrePasada.get(paso.rutaPasoId);
        if (trazaPre) ejecucion.mutacionAplicada = trazaPre;
        ejecucion.esOpcional = paso.modoActivacion === 'OPCIONAL';
        pasosEjecutados.push(ejecucion);

        if (
          errores.some(
            (error) =>
              error.rutaPasoId === paso.rutaPasoId &&
              error.severidad === 'ERROR',
          )
        ) {
          break;
        }

        if (ejecucion.outputsCanonicos) {
          for (const [key, value] of Object.entries(
            ejecucion.outputsCanonicos,
          )) {
            if (value === null || value === undefined) continue;
            if (
              outputsAcumulados.has(key) &&
              !outputsAmbiguosAdvertidos.has(key)
            ) {
              outputsAmbiguosAdvertidos.add(key);
              errores.push({
                codigo: 'output_canonico_ambiguo',
                severidad: 'WARNING',
                mensaje: `Más de un paso publicó el output "${key}"; se conserva el último valor.`,
                rutaPasoId: paso.rutaPasoId,
                rutaPasoOrden: paso.rutaPasoOrden,
                familiaCodigo: paso.familiaCodigo,
                contexto: { outputCanonico: key },
                sugerencia:
                  'Configurar el consumidor con un origen explícito cuando haya más de un emisor.',
              });
            }
            (jobContext as Record<string, unknown>)[key] = value;
            outputsAcumulados.add(key);
          }
        }
        if (ejecucion.capacidades?.length) {
          const ctx = jobContext as Record<string, unknown>;
          const porPaso = (ctx[KEY_CAPACIDADES_POR_PASO] ?? {}) as Record<
            string,
            CapacidadEmitida[]
          >;
          porPaso[paso.rutaPasoId] = ejecucion.capacidades;
          ctx[KEY_CAPACIDADES_POR_PASO] = porPaso;
        }

        const derivadorDecl = resolverFamilia(paso.familiaCodigo)?.derivador;
        if (derivadorDecl && ejecucion.activado) {
          const derivacion =
            derivacionesDelJobContext(contextoPaso)[paso.configPasoId];
          if (!derivacion || derivacion.diagnostico) {
            errores.push({
              codigo: derivacion?.diagnostico?.codigo ?? derivadorDecl.codigoSinDatos ?? 'derivador_sin_datos',
              severidad: 'ERROR',
              rutaPasoId: paso.rutaPasoId,
              rutaPasoOrden: paso.rutaPasoOrden,
              familiaCodigo: paso.familiaCodigo,
              mensaje: derivacion?.diagnostico?.mensaje ?? `El paso "${ejecucion.nombreVisible ?? paso.familiaCodigo}" ${derivadorDecl.mensajeSinDatos}`,
              sugerencia: derivacion?.diagnostico?.sugerencia ?? derivadorDecl.sugerenciaSinDatos,
            });
          } else {
            const layout = derivacion.traza?.ojalesLayout as
              | PasoEjecutado['ojalesLayout']
              | undefined;
            if (layout?.length) {
              ejecucion.ojalesLayout = layout;
              ejecucion.ojalesConfig = derivacion.traza
                ?.ojalesConfig as PasoEjecutado['ojalesConfig'];
            }
          }
        }

        if (codigosVinculados.length > 0 && ejecucion.activado) {
          incorporacionComponentesTotal += ejecucion.costoTotal;
        }
      }

      if (errores.some((error) => error.severidad === 'ERROR')) {
        return fallar(errores);
      }

      // Los cargos y buckets se recalculan recién ahora: ya incluyen el costo
      // real de los pasos internos, sus materiales y su tercerización.
      cargosDirectosCotizacion = this.aplicarCargosCotizacion(
        producto.cargosDirectosCotizacion,
        jobContext,
        pasosEjecutados.reduce((acc, paso) => acc + paso.costoTotal, 0),
        errores,
      );
      if (errores.some((error) => error.severidad === 'ERROR')) {
        return fallar(errores);
      }
      tiempoTotal = pasosEjecutados.reduce(
        (acc, paso) => acc + (paso.tiempo?.costo ?? 0),
        0,
      );
      materialesTotal = pasosEjecutados.reduce(
        (acc, paso) =>
          acc +
          (paso.materiales?.reduce(
            (subtotal, material) => subtotal + material.costoTotal,
            0,
          ) ?? 0),
        0,
      );
      tiempoExtraTotal = pasosEjecutados.reduce(
        (acc, paso) =>
          acc +
          (paso.tiempo?.tiemposExtra?.reduce(
            (subtotal, bloque) => subtotal + bloque.costo,
            0,
          ) ?? 0),
        0,
      );
      cargosDirectosPasoTotal = pasosEjecutados.reduce(
        (acc, paso) =>
          acc +
          (paso.cargosDirectosPaso?.reduce(
            (subtotal, cargo) => subtotal + cargo.monto,
            0,
          ) ?? 0),
        0,
      );
      cargosDirectosCotizacionTotal = cargosDirectosCotizacion.reduce(
        (acc, cargo) => acc + cargo.monto,
        0,
      );
      cargosDirectosTotal =
        cargosDirectosPasoTotal + cargosDirectosCotizacionTotal;
      cargosSinMargenTotal =
        pasosEjecutados.reduce(
          (acc, paso) =>
            acc +
            (paso.cargosDirectosPaso?.reduce(
              (subtotal, cargo) =>
                subtotal + (cargo.aplicaMargen ? 0 : cargo.monto),
              0,
            ) ?? 0),
          0,
        ) +
        cargosDirectosCotizacion.reduce(
          (acc, cargo) => acc + (cargo.aplicaMargen ? 0 : cargo.monto),
          0,
        );
      tercerizadoTotal = pasosEjecutados.reduce(
        (acc, paso) =>
          acc +
          (paso.tercerizado
            ? paso.costoTotal -
              (paso.materiales?.reduce(
                (subtotal, material) => subtotal + material.costoTotal,
                0,
              ) ?? 0)
            : 0),
        0,
      );

      const operacionesResueltas: Array<
        | ReturnType<typeof resolverOperacionesIncorporacion>[number]
        | ReturnType<typeof resolverPasoCompuesto>[number]
      > = [];
      try {
        if (recetaPublicada.pasosCompuestos?.length) {
          const nombresComponentes = Object.fromEntries(
            componentesOrdenados.map((item) => [item.codigo, item.nombre]),
          );
          for (const pasoCompuesto of recetaPublicada.pasosCompuestos) {
            operacionesResueltas.push(
              ...resolverPasoCompuesto({
                configuracion: pasoCompuesto,
                contextoPadre: jobContext as unknown as Record<string, unknown>,
                outputsComponentes,
                nombresComponentes,
              }),
            );
          }
        } else {
          for (const componente of componentesOrdenados) {
            if (!componente.requerido) continue;
            const tieneOcurrencias = componentesFabricados.some(
              (costeado) =>
                (costeado.plantillaCodigo ?? costeado.codigo) ===
                componente.codigo,
            );
            if (!tieneOcurrencias) continue;
            operacionesResueltas.push(
              ...resolverOperacionesIncorporacion({
                configuracion: componente.configuracionJson,
                contextoPadre: jobContext as unknown as Record<string, unknown>,
                outputsComponentes,
                componenteCodigo: componente.codigo,
                componenteNombre: componente.nombre,
                nodoDestinoClave: componente.nodoIncorporacionClave,
              }),
            );
          }
        }
      } catch (error) {
        return fallar([
          {
            codigo: 'operacion_incorporacion_invalida',
            severidad: 'ERROR',
            mensaje:
              error instanceof Error
                ? error.message
                : 'No se pudieron calcular las operaciones del paso compuesto.',
            sugerencia: 'Revisá la configuración del paso compuesto en la BOM.',
          },
        ]);
      }
      for (const operacion of operacionesResueltas) {
        const pasoDestino = pasosEjecutados.find(
          (paso) =>
            `ruta:${paso.rutaPasoId}` === operacion.nodoDestinoClave ||
            `extra:${paso.rutaPasoId}` === operacion.nodoDestinoClave,
        );
        if (!pasoDestino?.activado || !pasoDestino.tiempo) {
          return fallar([
            {
              codigo: 'paso_compuesto_no_disponible',
              severidad: 'ERROR',
              mensaje: `La operación "${operacion.nombre}" apunta a un paso de incorporación que no está activo.`,
              sugerencia:
                'Elegí un paso obligatorio y vigente como nodo de incorporación.',
            },
          ]);
        }
        const tarifaHora = Number(pasoDestino.tiempo.tarifaHora ?? 0);
        if (!(tarifaHora > 0)) {
          return fallar([
            {
              codigo: 'paso_compuesto_sin_tarifa',
              severidad: 'ERROR',
              mensaje: `El paso compuesto "${pasoDestino.nombreVisible ?? pasoDestino.familiaCodigo}" no tiene una tarifa horaria válida para costear "${operacion.nombre}".`,
              sugerencia:
                'Asigná al paso de ensamblaje un centro de costo con tarifa publicada.',
            },
          ]);
        }
        const costo =
          (operacion.duracionMin / 60) *
          tarifaHora *
          operacion.dotacionOperarios;
        const costeada = {
          ...operacion,
          centroCostoId: pasoDestino.tiempo.centroCostoId ?? null,
          centroCostoNombre: pasoDestino.tiempo.centroCostoNombre ?? null,
          tarifaHora,
          costo,
        };
        pasoDestino.operacionesIncorporacion = [
          ...(pasoDestino.operacionesIncorporacion ?? []),
          costeada,
        ];
        pasoDestino.tiempo.demandaHumana = combinarDemandas([
          demandaDesdeTiempo(pasoDestino.tiempo),
          {version:1, verificada:true, fases:[{minutos:operacion.duracionMin,personas:operacion.dotacionOperarios}]},
        ], pasoDestino.tiempo.totalMin + operacion.duracionMin);
        pasoDestino.tiempo.runMin += operacion.duracionMin;
        pasoDestino.tiempo.totalMin += operacion.duracionMin;
        pasoDestino.tiempo.costo += costo;
        pasoDestino.costoTotal += costo;
        tiempoTotal += costo;
        incorporacionComponentesTotal += costo;
        const codigosRelacionados =
          'componentesCodigos' in operacion
            ? (operacion.componentesCodigos ?? [])
            : 'componenteCodigo' in operacion && operacion.componenteCodigo
              ? [operacion.componenteCodigo]
              : [];
        for (const codigo of codigosRelacionados) {
          const componenteCosteado = componentesFabricados.find(
            (item) => item.codigo === codigo,
          );
          if (componenteCosteado) {
            componenteCosteado.operacionesIncorporacion = [
              ...(componenteCosteado.operacionesIncorporacion ?? []),
              costeada,
            ];
          }
        }
      }
    }
    // F4.4.2 — la política opt-in aplica el lote rectangular antes de cerrar
    // los totales. Así F4.3 recibe costos ya reconciliados y no hay un ajuste
    // comercial posterior capaz de duplicar margen, impuestos o redondeo.
    // La topología se expresa con nodos ejecutables, incluidos los contenedores
    // compuestos, no con sus operaciones privadas de cálculo.
    for (const paso of pasosEjecutados) {
      if (paso.materialSinImpresion && !esMaterialSinImpresion(paso)) delete paso.materialSinImpresion;
      paso.requiereMaquina = !paso.materialSinImpresion && !admitePasoSinMaquina(paso.familiaCodigo);
      paso.plantillaCodigo = resolverFamilia(paso.familiaCodigo)?.plantillaCodigo ?? null;
    }
    const pasosOperativos = consolidarEtapasCompuestas(pasosEjecutados);
    const grafoProduccion =
      (recetaPublicada?.snapshot &&
      typeof recetaPublicada.snapshot === 'object' &&
      !Array.isArray(recetaPublicada.snapshot)
        ? ((recetaPublicada.snapshot as Record<string, unknown>)
            .grafoProduccion as CotizacionResultado['grafoProduccion'])
        : undefined) ?? null;
    const analisisNestingCompuesto = recetaPublicada?.componentes.length
      ? await aplicarNestingCompuesto({
          politica: leerPoliticaNestingCompuesto(
            producto.atributosComercialesJson,
          ),
          tenantId: input.tenantId,
          productoPadreId: producto.productoId,
          recetaRevisionId: recetaPublicada.id,
          componentes: componentesFabricados,
          grafoProduccion,
          pasosPadre: pasosOperativos,
          ...(this.analisisVectorialAsync
            ? {
                resolverNestingIrregular: (problema) =>
                  this.analisisVectorialAsync!.resolverProblemaParaCotizacion({
                    tenantId: input.tenantId,
                    problema,
                    claveSolicitud: `cotizacion-compuesta-${producto.productoId}-${recetaPublicada.id}`,
                  }),
              }
            : {}),
        })
      : undefined;
    const componentesFabricadosTotal = componentesFabricados.reduce(
      (totalComponentes, componente) =>
        totalComponentes + componente.costoTotal,
      0,
    );
    const total =
      tiempoTotal +
      tiempoExtraTotal +
      materialesTotal +
      cargosDirectosTotal +
      tercerizadoTotal +
      componentesFabricadosTotal;
    const cantidadEfectiva = jobContext.cantidad ?? 1;
    const cantidadComercialReal = this.resolverCantidadComercialBase(
      producto,
      jobContext,
      pasosEjecutados,
    );
    const minimoComercialContext = this.resolverMinimoComercialContext(
      producto,
      cantidadComercialReal,
      pasosEjecutados,
    );
    if (minimoComercialContext.error) {
      return fallar([minimoComercialContext.error]);
    }
    const errorMinimo = this.validarMinimoComercial(
      producto,
      minimoComercialContext,
    );
    if (errorMinimo) {
      return fallar([errorMinimo]);
    }
    const cantidadComercialPricing = this.resolverCantidadComercialPricing(
      producto,
      jobContext,
      pasosEjecutados,
      minimoComercialContext,
    );
    const costoUnitarioComercial = this.resolverCostoUnitarioComercial(
      total,
      minimoComercialContext.base === 'pliegos_impresos'
        ? minimoComercialContext.cantidadReal
        : cantidadComercialReal,
      cantidadComercialPricing,
    );
    const costoSinMargenUnitario = this.resolverCostoUnitarioComercial(
      cargosSinMargenTotal,
      minimoComercialContext.base === 'pliegos_impresos'
        ? minimoComercialContext.cantidadReal
        : cantidadComercialReal,
      cantidadComercialPricing,
    );
    const outputsComposicion = extraerSalidasPublicasComposicion(
      jobContext as unknown as Record<string, unknown>,
      catalogoSalidasPublicasComposicion(
        producto.pasos.map((paso) => ({
          familiaCodigo: paso.familiaCodigo,
          nombreVisible: paso.nombreVisible,
        })),
      ),
    );

    // 4.2.2: las operaciones internas ya aportaron sus tiempos, materiales y
    // costos a los totales. Desde este límite se exponen como una única etapa
    // operativa para que OT y Tablero no materialicen estados independientes.
    const desgloseCostosPricingCompuesto = recetaPublicada?.componentes.length
      ? asignarCostosPricingCompuesto({
          precioConfigPadre: producto.precioConfigJson,
          costoTotal: total,
          componentes: componentesFabricados.map((componente) => ({
            productoId: componente.productoId,
            codigo: componente.codigo,
            nombre: componente.nombre,
            costoTotal: componente.costoTotal,
            politica:
              componente.pricing ??
              ({ version: 1, modo: 'HEREDAR_PADRE' } as const),
          })),
        })
      : undefined;

    const contextoMoneda = monedaCotizacionContext.getStore();
    const cotizacion: CotizacionResultado = {
      ...(contextoMoneda
        ? {
            tipoCambio: contextoMoneda.cambio,
            costosMaterialesMoneda: [...contextoMoneda.materiales.values()],
          }
        : {}),
      productoId: producto.productoId,
      productoNombre: producto.productoNombre,
      rutaAlternativaId: producto.rutaAlternativaId,
      rutaNombre: producto.rutaAlternativaNombre,
      periodoTarifario: periodo,
      cantidadEfectiva,
      cantidadPedida: input.jobContext.cantidad,
      cantidadComercialReal,
      cantidadComercialPricing,
      unidadComercialPricing:
        minimoComercialContext.base === 'pliegos_impresos'
          ? 'pliegos'
          : producto.unidadComercial,
      minimoComercialAplicado: this.buildMinimoComercialAplicado(
        producto,
        minimoComercialContext,
        cantidadComercialPricing,
      ),
      receta: recetaPublicada
        ? {
            revisionId: recetaPublicada.id,
            version: recetaPublicada.version,
            huella: recetaPublicada.huella,
          }
        : null,
      grafoProduccion,
      costos: {
        tiempoTotal,
        tiempoExtraTotal,
        materialesTotal,
        cargosDirectosTotal,
        cargosSinMargenTotal,
        tercerizadoTotal,
        componentesFabricadosTotal,
        incorporacionComponentesTotal,
        total,
        unitario: costoUnitarioComercial,
      },
      componentesFabricados,
      desgloseCostosPricingCompuesto,
      analisisNestingCompuesto,
      outputsComposicion,
      pasos: pasosOperativos,
      cargosDirectosCotizacion,
    };

    let desglose: Awaited<ReturnType<typeof this.calcularPrecioConSnapshots>>;
    try {
      // Sprint 5.a — Desglose completo (impuestos + comisiones + override cliente).
      // Se calcula en cualquier caso (no sólo al guardar) para que el cotizador en
      // preview muestre el precio bruto real.
      desglose = await this.calcularPrecioConSnapshots({
        tenantId: input.tenantId,
        productoId: input.productoId,
        clienteId: input.clienteId ?? undefined,
        costoUnitario: cotizacion.costos.unitario,
        costoSinMargenUnitario,
        costosPasosUnitarios: escalarCostosPasos(
          costosPasosPrecio(pasosOperativos, componentesFabricados),
          this.resolverCostoUnitarioComercial(
            1,
            minimoComercialContext.base === 'pliegos_impresos'
              ? minimoComercialContext.cantidadReal
              : cantidadComercialReal,
            cantidadComercialPricing,
          ),
        ),
        costosPasosPropiosTotales: costosPasosPrecio(pasosOperativos),
        cantidad: cantidadComercialPricing,
        descuento: input.descuento ?? null,
        desgloseCostosPricingCompuesto,
        componentesFabricados,
      });
    } catch (error) {
      const esperado = error instanceof BadRequestException;
      if (!esperado) {
        this.logger.error(
          `Fallo inesperado calculando precio [quoteRunId=${quoteRunId}]`,
          textoErrorLog(error),
        );
      }
      return fallar([
        {
          codigo: 'PRECIO_NO_CALCULABLE',
          severidad: 'ERROR',
          mensaje: esperado
            ? error.message
            : 'No se pudo calcular el precio comercial del producto.',
          contexto: {
            productoId: producto.productoId,
            unidadComercial: producto.unidadComercial,
            cantidadComercialPricing,
            costoUnitario: cotizacion.costos.unitario,
          },
          sugerencia:
            'Revisá el margen objetivo, impuestos y comisiones configurados en Pricing.',
        },
      ]);
    }
    if (desglose) {
      cotizacion.desglosePrecio = {
        precioConfig: desglose.snapshots.precioConfig as never,
        impuestos: desglose.snapshots.impuestos,
        comisiones: desglose.snapshots.comisiones,
        precioEspecialCliente: desglose.snapshots.precioEspecialCliente
          ? {
              precioEspecialId:
                desglose.snapshots.precioEspecialCliente.precioEspecialId,
              clienteId: desglose.snapshots.precioEspecialCliente.clienteId,
            }
          : null,
        precioBase: desglose.precioBase,
        totalComisiones: desglose.totalComisiones,
        totalImpuestos: desglose.totalImpuestos,
        margenEfectivoPct: desglose.margenEfectivoPct,
        trasladoSinMargenUnitario: desglose.trasladoSinMargenUnitario,
        precioNetoUnitario: desglose.precioNetoUnitario,
        precioBrutoUnitario: desglose.precioBrutoUnitario,
        precioNetoTotal: desglose.precioNetoTotal,
        precioBrutoTotal: desglose.precioBrutoTotal,
        descuento: desglose.descuento,
      };
      // Compatibilidad del contrato anterior, proyectada desde la MISMA fuente
      // autoritativa. Ya no se ejecuta un segundo algoritmo de precio.
      cotizacion.precio = {
        metodoUsado: desglose.snapshots.precioConfig.metodoCalculo,
        precioUnitario: desglose.precioNetoUnitario,
        precioTotal: desglose.precioNetoTotal,
        margenAplicadoPct: desglose.margenEfectivoPct,
        margenNegativo: desglose.margenEfectivoPct < 0,
      };
      cotizacion.desglosePricingCompuesto = desglose.pricingCompuesto;
    }

    const cotizacionReferenciaMinimo =
      await this.resolverCotizacionReferenciaMinimoComercial({
        input,
        producto,
        minimoContext: minimoComercialContext,
        cantidadComercialReal,
        cantidadComercialPricing,
        omitir: opciones?.omitirPrecioReferenciaMinimo ?? false,
      });
    if (cotizacionReferenciaMinimo?.desglosePrecio) {
      cotizacion.precio = cotizacionReferenciaMinimo.precio;
      cotizacion.desglosePrecio = cotizacionReferenciaMinimo.desglosePrecio;
      cotizacion.desglosePricingCompuesto =
        cotizacionReferenciaMinimo.desglosePricingCompuesto;
    }

    vectorCacheHit = nestingVectorialFueReutilizado(jobContext);
    this.logger.log({
      event: 'motor_cotizacion_completada',
      quoteRunId,
      durationMs: Date.now() - startedAt,
      tenantId: input.tenantId,
      productoId: input.productoId,
      rutaAlternativaId: cotizacion.rutaAlternativaId,
      pasos: cotizacion.pasos.length,
      warningCodes: errores
        .filter((error) => error.severidad === 'WARNING')
        .map((error) => error.codigo),
      vectorCacheHit,
      motorVersion: MOTOR_CONTRACT_VERSION,
    });
    return {
      exitoso: true,
      errores,
      metadata: {
        quoteRunId,
        motorVersion: MOTOR_CONTRACT_VERSION,
        durationMs: Date.now() - startedAt,
        vectorCacheHit,
      },
      cotizacion,
    };
  }

  /**
   * F.2.11 — Cotiza y persiste el resultado como CotizacionItem con snapshot
   * completo (sub-tema 07 §7).
   *
   * Crea (o agrega a) una Cotizacion + un CotizacionItem con:
   *  - jobContextJson (input del comercial al cotizar)
   *  - snapshotJson (ruta + producto + materiales + valores + cargos +
   *    selección de ruta alternativa)
   *  - costoUnitario, costoTotal, trazabilidadJson
   *
   * Si `cotizacionId` se pasa, agrega item a esa cotización; si no, crea
   * una cotización nueva en estado borrador.
   */
  async cotizarYGuardar(
    input: CotizarInput & { cotizacionId?: string },
  ): Promise<{
    result: CotizarOutput;
    cotizacionId?: string;
    cotizacionItemId?: string;
  }> {
    await this.capacidadesPlan.exigirTodas(input.tenantId, [
      'cotizacion',
      ...capacidadesJobCopiado(input.jobContext),
      ...capacidadesJobGeometria(input.jobContext),
    ]);
    if (this.tipoCambio && !monedaCotizacionContext.getStore()) {
      let id = input.tipoCambioId;
      if (input.cotizacionId) {
        const padre = await this.prisma.cotizacion.findFirst({
          where: { id: input.cotizacionId, tenantId: input.tenantId },
          select: { tipoCambioId: true },
        });
        if (!padre)
          throw new NotFoundException('No se encontró la cotización.');
        if (padre.tipoCambioId && id && id !== padre.tipoCambioId)
          throw new BadRequestException(
            'El tipo de cambio debe ser el mismo para todos los ítems. Recotizá el documento completo para cambiarlo.',
          );
        id = padre.tipoCambioId ?? id;
      }
      const cambio = id
        ? await this.tipoCambio.obtenerParaCotizar(input.tenantId, id)
        : await this.tipoCambio.crear(input.tenantId, input.usuarioId ?? null);
      return monedaCotizacionContext.run(
        { tenantId: input.tenantId, cambio, materiales: new Map() },
        () => this.cotizarYGuardar({ ...input, tipoCambioId: cambio.id }),
      );
    }
    // Cargamos el producto una sola vez y lo reutilizamos tanto para cotizar
    // como para el snapshot (A2: evita recargar el "include gigante"). Si la
    // carga falla, dejamos que cotizar produzca el error estándar.
    let producto: ProductoCargado | null = null;
    try {
      producto = await this.cargarProductoYRuta(
        input.tenantId,
        input.productoId,
        input.rutaAlternativaId ?? null,
        input.jobContext,
      );
    } catch {
      producto = null;
    }
    const receta =
      producto && this.recetasProducto
        ? await this.recetasProducto.resolverPublicadaParaCotizar(
            input.tenantId,
            input.productoId,
            producto.rutaAlternativaId,
          )
        : null;
    const result = await this.cotizar(
      input,
      producto
        ? { productoPrecargado: producto, recetaPrecargada: receta }
        : undefined,
    );
    if (!result.exitoso || !result.cotizacion || !producto) {
      return { result };
    }

    // Crear (o reusar) la cotización y su item de forma ATÓMICA (M6): si el
    // item falla, no queda una cotización borrador huérfana.
    const datosCrudos = this.buildCotizacionItemData({
      tenantId: input.tenantId,
      cotizacionId: input.cotizacionId ?? '',
      productoId: input.productoId,
      jobContext: input.jobContext,
      producto,
      cotizacion: result.cotizacion,
      descuento: input.descuento ?? null,
      inputHash: hashCotizacionInput(input),
      periodo: result.cotizacion.periodoTarifario,
      receta,
    });
    const datosItem =
      this.prisma.prepararSnapshot?.('CotizacionItem', datosCrudos) ?? datosCrudos;
    const { cotizacionId, itemId } = await this.prisma.$transaction(
      async (tx) => {
        await this.exigirGuardadoCotizacion(
          tx,
          input.tenantId,
          input.productoId,
          input.jobContext,
          Boolean(result.cotizacion?.desglosePrecio?.precioEspecialCliente),
        );
        let cid = input.cotizacionId;
        if (cid) {
          // La cotización debe pertenecer al tenant y estar en borrador
          // (evita IDOR de escritura cross-tenant).
          const existente = await tx.cotizacion.findFirst({
            where: { id: cid, tenantId: input.tenantId },
            select: { id: true, estado: true, numero: true, tipoCambioId: true },
          });
          if (!existente) {
            throw new NotFoundException('No se encontró la cotización.');
          }
          if (existente.estado !== 'borrador' || existente.numero) {
            throw new BadRequestException(
              'Sólo se pueden agregar items a una cotización sin formalizar. Creá una nueva versión del presupuesto.',
            );
          }
          const cambioId = monedaCotizacionContext.getStore()?.cambio.id;
          if (
            existente.tipoCambioId &&
            cambioId &&
            existente.tipoCambioId !== cambioId
          )
            throw new BadRequestException(
              'La cotización tiene otro tipo de cambio. Recargá el documento antes de guardar.',
            );
          // Toma un lock de escritura sobre el borrador hasta insertar el
          // item. Si otro proceso lo emitió entre el SELECT y este punto, el
          // predicado se reevalúa al obtener el lock y no se persiste nada.
          const lock = await tx.cotizacion.updateMany({
            where: {
              id: cid,
              tenantId: input.tenantId,
              estado: 'borrador',
              numero: null,
              tipoCambioId: existente.tipoCambioId,
            },
            data: {
              updatedAt: new Date(),
              ...(cambioId ? { tipoCambioId: cambioId } : {}),
            },
          });
          if (lock.count !== 1) {
            throw new BadRequestException(
              'La cotización dejó de estar en borrador mientras se agregaba el item.',
            );
          }
        } else {
          // El cliente asociado debe pertenecer al tenant.
          if (input.clienteId) {
            const cliente = await tx.cliente.findFirst({
              where: { id: input.clienteId, tenantId: input.tenantId },
              select: { id: true },
            });
            if (!cliente) {
              throw new NotFoundException('No se encontró el cliente.');
            }
          }
          const nueva = await tx.cotizacion.create({
            data: {
              tenantId: input.tenantId,
              clienteId: input.clienteId ?? null,
              tipoCambioId: monedaCotizacionContext.getStore()?.cambio.id,
              estado: 'borrador',
            },
          });
          cid = nueva.id;
        }

        const item = await tx.cotizacionItem.create({
          data: { ...datosItem, cotizacionId: cid },
          select: { id: true },
        });

        return { cotizacionId: cid, itemId: item.id };
      },
    );

    return { result, cotizacionId, cotizacionItemId: itemId };
  }

  async recotizarItem(input: {
    tenantId: string;
    cotizacionItemId: string;
    contextoMateriales?: CotizarInput['contextoMateriales'];
    ordenTrabajoId?: string;
    tipoCambioId?: string;
    usuarioId?: string;
    rutaAlternativaId?: string | null;
    jobContext: JobContext;
    clienteId?: string | null;
    periodo?: string | null;
    descuento?: { tipo: 'PORCENTAJE' | 'MONTO'; valor: number } | null;
  }): Promise<{
    result: CotizarOutput;
    cotizacionId?: string;
    cotizacionItemId?: string;
  }> {
    await this.capacidadesPlan.exigir(input.tenantId, 'cotizacion');
    const item = await this.prisma.cotizacionItem.findFirst({
      where: { id: input.cotizacionItemId, tenantId: input.tenantId },
      include: {
        cotizacion: {
          select: {
            id: true,
            estado: true,
            numero: true,
            clienteId: true,
            tipoCambioId: true,
          },
        },
      },
    });
    if (!item) {
      throw new NotFoundException('No se encontró el item de cotización.');
    }
    if (!item.productoId || item.origen === 'TRABAJO_MEDIDA') {
      throw new BadRequestException('Los trabajos a medida se editan desde su configurador manual.');
    }
    const productoId = item.productoId;
    if (item.cotizacion.estado !== 'borrador' || item.cotizacion.numero) {
      throw new BadRequestException(
        'Para editar un presupuesto guardado, creá una nueva versión. Sólo se recotizan directamente las cotizaciones sin formalizar.',
      );
    }

    if (this.tipoCambio && !monedaCotizacionContext.getStore()) {
      const id = input.tipoCambioId ?? item.cotizacion.tipoCambioId;
      if (item.cotizacion.tipoCambioId && id !== item.cotizacion.tipoCambioId)
        throw new BadRequestException(
          'Para cambiar el tipo de cambio recotizá todos los ítems del documento.',
        );
      const cambio = id
        ? await this.tipoCambio.obtenerParaCotizar(input.tenantId, id)
        : await this.tipoCambio.crear(input.tenantId, input.usuarioId ?? null);
      return monedaCotizacionContext.run(
        { tenantId: input.tenantId, cambio, materiales: new Map() },
        () => this.recotizarItem({ ...input, tipoCambioId: cambio.id }),
      );
    }
    const rutaAlternativaId =
      input.rutaAlternativaId ?? item.rutaAlternativaId ?? null;
    let producto: ProductoCargado | null = null;
    try {
      producto = await this.cargarProductoYRuta(
        input.tenantId,
        productoId,
        rutaAlternativaId,
      );
    } catch {
      producto = null;
    }
    const receta =
      producto && this.recetasProducto
        ? await this.recetasProducto.resolverPublicadaParaCotizar(
            input.tenantId,
            productoId,
            producto.rutaAlternativaId,
          )
        : null;
    const solicitud: CotizarInput = {
        contextoMateriales: input.contextoMateriales,
        ordenTrabajoId: input.ordenTrabajoId,
        tenantId: input.tenantId,
        productoId: item.productoId,
        rutaAlternativaId,
        jobContext: input.jobContext,
        clienteId: input.clienteId ?? item.cotizacion.clienteId ?? null,
        periodo: input.periodo ?? null,
        descuento: input.descuento ?? null,
    };
    const result = await this.cotizar(solicitud,
      producto
        ? { productoPrecargado: producto, recetaPrecargada: receta }
        : undefined,
    );
    if (!result.exitoso || !result.cotizacion || !producto) {
      return { result };
    }

    const datosCrudos = this.buildCotizacionItemData({
      tenantId: input.tenantId,
      cotizacionId: item.cotizacionId,
      productoId: item.productoId,
      jobContext: solicitud.jobContext,
      producto,
      cotizacion: result.cotizacion,
      descuento: input.descuento ?? null,
      inputHash: hashCotizacionInput({
        ...solicitud,
        productoId: item.productoId,
        rutaAlternativaId: result.cotizacion.rutaAlternativaId,
      }),
      periodo: result.cotizacion.periodoTarifario,
      receta,
    });
    const datosItem =
      this.prisma.prepararSnapshot?.('CotizacionItem', datosCrudos) ?? datosCrudos;

    await this.prisma.$transaction(async (tx) => {
      await this.exigirGuardadoCotizacion(
        tx,
        input.tenantId,
        productoId,
        solicitud.jobContext,
        Boolean(result.cotizacion?.desglosePrecio?.precioEspecialCliente),
      );
      const lock = await tx.cotizacion.updateMany({
        where: {
          id: item.cotizacionId,
          tenantId: input.tenantId,
          estado: 'borrador',
          numero: null,
        },
        data: {
          updatedAt: new Date(),
          ...(monedaCotizacionContext.getStore()
            ? { tipoCambioId: monedaCotizacionContext.getStore()!.cambio.id }
            : {}),
        },
      });
      if (lock.count !== 1) {
        throw new BadRequestException(
          'La cotización dejó de estar en borrador mientras se recotizaba. No se modificó el item.',
        );
      }
      const updateResult = await tx.cotizacionItem.updateMany({
        where: {
          id: item.id,
          tenantId: input.tenantId,
          cotizacionId: item.cotizacionId,
        },
        data: datosItem,
      });
      if (updateResult.count !== 1) {
        throw new NotFoundException('No se encontró el item de cotización.');
      }
    });

    return {
      result,
      cotizacionId: item.cotizacionId,
      cotizacionItemId: item.id,
    };
  }

  /** Calcular puede llevar tiempo: el contrato se revalida bajo el mismo lock
   * que usa su asignación, antes de escribir el borrador o su snapshot. */
  private async exigirGuardadoCotizacion(
    tx: Prisma.TransactionClient,
    tenantId: string,
    productoId: string,
    jobContext: JobContext,
    conPrecioEspecial: boolean,
  ) {
    await this.capacidadesPlan.exigirOperacionTx(tx, tenantId, [
      'cotizacion',
      ...capacidadesJobCopiado(jobContext),
      ...capacidadesJobGeometria(jobContext),
    ]);
    if (conPrecioEspecial) {
      await this.capacidadesPlan.exigirOperacionTx(
        tx, tenantId, ['precios_especiales'], ['precios_especiales'],
      );
    }
    const producto = await tx.producto.findFirst({
      where: { id: productoId, tenantId },
      select: { codigo: true, sistemaCodigo: true },
    });
    if (!producto) throw new NotFoundException('No se encontró el producto.');
    await this.capacidadesPlan.exigirTodas(
      tenantId,
      capacidadesProductoCopiado(producto, jobContext),
      tx,
    );
  }

  private buildCotizacionItemData(args: {
    tenantId: string;
    cotizacionId: string;
    productoId: string;
    jobContext: JobContext;
    producto: ProductoCargado;
    cotizacion: CotizacionResultado;
    descuento?: { tipo: 'PORCENTAJE' | 'MONTO'; valor: number } | null;
    inputHash: string;
    periodo: string;
    receta?: {
      id: string;
      version: number;
      huella: string;
      snapshot: unknown;
    } | null;
  }) {
    const desglosePrecio = args.cotizacion.desglosePrecio;
    // La unidad visible de copiado puede diferir de la del costeador:
    // planos en lugar de ML y libros anillados en lugar de hojas. Conservar
    // la cantidad productiva en el snapshot y expresar los unitarios por
    // la misma unidad que construirItems devuelve para revisar la OT.
    const copiado = args.jobContext._centroCopiado as
      | { modo?: unknown; esTomo?: unknown; terminaciones?: unknown }
      | undefined;
    const esPlanoCopiado = copiado?.modo === 'CAD';
    const juegos = Number(args.jobContext.juegos);
    const esLibroCopiado =
      !esPlanoCopiado &&
      copiado?.esTomo === false &&
      Array.isArray(copiado.terminaciones) &&
      copiado.terminaciones.includes('Anillado') &&
      Number.isInteger(juegos) &&
      juegos > 0;
    const unidadCopiado = esPlanoCopiado
      ? 'u'
      : esLibroCopiado
        ? 'libros'
        : null;
    const cantidadItem = esLibroCopiado
      ? juegos
      : esPlanoCopiado
        ? args.cotizacion.cantidadPedida
        : args.cotizacion.cantidadComercialReal;
    const unitarioCopiado = (total: number) =>
      new Prisma.Decimal(total).div(cantidadItem).toString();
    const precioResultado = desglosePrecio
      ? {
          precioUnitario: desglosePrecio.precioBrutoUnitario,
          precioTotal: desglosePrecio.precioBrutoTotal,
          snapshots: {
            precioConfig: desglosePrecio.precioConfig,
            impuestos: desglosePrecio.impuestos,
            comisiones: desglosePrecio.comisiones,
            precioEspecialCliente: desglosePrecio.precioEspecialCliente,
          },
        }
      : null;

    return {
      tenantId: args.tenantId,
      cotizacionId: args.cotizacionId,
      productoId: args.productoId,
      rutaAlternativaId: args.cotizacion.rutaAlternativaId,
      recetaRevisionId: args.receta?.id ?? null,
      recetaVersion: args.receta?.version ?? null,
      recetaHuella: args.receta?.huella ?? null,
      cantidad: cantidadItem.toString(),
      jobContextJson: args.jobContext as never,
      snapshotJson: {
        tipoCambio: args.cotizacion.tipoCambio ?? null,
        costosMaterialesMoneda: args.cotizacion.costosMaterialesMoneda ?? [],
        motor: {
          contractVersion: MOTOR_CONTRACT_VERSION,
          buildSha:
            process.env.BUILD_SHA ?? process.env.GIT_SHA ?? 'development',
          inputHash: args.inputHash,
          periodoTarifario: args.periodo,
          generadoAt: new Date().toISOString(),
        },
        producto: {
          id: args.producto.productoId,
          codigo: args.producto.productoCodigo,
          nombre: args.producto.productoNombre,
          unidadComercial: unidadCopiado ?? args.producto.unidadComercial,
          modoMedidas: args.producto.modoMedidas,
          minimoComercialBase: args.producto.minimoComercialBase,
        },
        receta: args.receta
          ? {
              revisionId: args.receta.id,
              version: args.receta.version,
              huella: args.receta.huella,
              bom: args.receta.snapshot,
            }
          : null,
        ruta: {
          id: args.producto.rutaId,
          version: args.producto.rutaVersion,
          codigo: args.producto.rutaCodigo,
          nombre: args.producto.rutaNombre,
          alternativa: args.producto.rutaAlternativaNombre,
          pasos: args.producto.pasos.map((p) => ({
            rutaPasoId: p.rutaPasoId,
            configPasoId: p.configPasoId,
            orden: p.rutaPasoOrden,
            familia: p.familiaCodigo,
            maquina: p.maquina?.codigo,
            maquinaId: p.maquina?.id,
            perfil: p.perfil?.nombre,
            perfilId: p.perfil?.id,
            materialesEnSlots: p.slots.map((s) => ({
              slot: s.slotCodigo,
              modo: s.modoSeleccion,
              materialSku: s.materialVariante?.sku,
            })),
          })),
        },
        ejecucion: {
          cantidadEfectiva: args.cotizacion.cantidadEfectiva,
          cantidadPedida: args.cotizacion.cantidadPedida,
          cantidadComercialReal: args.cotizacion.cantidadComercialReal,
          cantidadComercialPricing: args.cotizacion.cantidadComercialPricing,
          unidadComercialPricing: args.cotizacion.unidadComercialPricing,
          minimoComercialAplicado: args.cotizacion.minimoComercialAplicado,
          costos: args.cotizacion.costos,
        },
      } as never,
      costoUnitario: unidadCopiado
        ? unitarioCopiado(args.cotizacion.costos.total)
        : args.cotizacion.costos.unitario.toString(),
      costoTotal: args.cotizacion.costos.total.toString(),
      precioNetoUnitario:
        unidadCopiado && desglosePrecio
          ? unitarioCopiado(desglosePrecio.precioNetoTotal)
          : desglosePrecio?.precioNetoUnitario?.toString() ?? null,
      precioNetoTotal: desglosePrecio?.precioNetoTotal?.toString() ?? null,
      impuestosPorFueraTotal: desglosePrecio
        ? Math.max(
            0,
            desglosePrecio.precioBrutoTotal - desglosePrecio.precioNetoTotal,
          ).toString()
        : null,
      precioUnitario:
        unidadCopiado && precioResultado
          ? unitarioCopiado(precioResultado.precioTotal)
          : precioResultado?.precioUnitario?.toString() ?? null,
      precioTotal: precioResultado?.precioTotal?.toString() ?? null,
      descuentoTipo: args.descuento?.tipo ?? null,
      descuentoValor:
        args.descuento?.valor != null ? args.descuento.valor.toString() : null,
      descuentoMonto:
        desglosePrecio?.descuento.montoTotal != null
          ? desglosePrecio.descuento.montoTotal.toString()
          : null,
      trazabilidadJson: {
        pasos: args.cotizacion.pasos,
        componentesFabricados: args.cotizacion.componentesFabricados ?? [],
        desgloseCostosPricingCompuesto:
          args.cotizacion.desgloseCostosPricingCompuesto ?? null,
        desglosePricingCompuesto:
          args.cotizacion.desglosePricingCompuesto ?? null,
        analisisNestingCompuesto:
          args.cotizacion.analisisNestingCompuesto ?? null,
        cargosDirectosCotizacion: args.cotizacion.cargosDirectosCotizacion,
      } as never,
      precioConfigSnapshotJson: (precioResultado?.snapshots.precioConfig ??
        null) as never,
      impuestosSnapshotJson: (precioResultado?.snapshots.impuestos ??
        null) as never,
      comisionesSnapshotJson: (precioResultado?.snapshots.comisiones ??
        null) as never,
      precioEspecialClienteSnapshotJson: (precioResultado?.snapshots
        .precioEspecialCliente ?? null) as never,
    };
  }

  /**
   * Sprint 5.a — Resuelve la capa comercial al cotizar:
   *   1) Lee `precioConfigJson` del producto (o del override por cliente si aplica).
   *   2) Carga impuestos y comisiones aplicados al producto (con sus catálogos).
   *   3) Llama a `AplicarPrecioService.aplicar()` con todo eso y el costo del motor.
   *
   * Devuelve `null` si el producto no tiene `precioConfigJson` configurado
   * (caso transición: producto creado sin Tab Precio). En ese caso el item
   * se persiste sin precio y la UI mostrará "—".
   */
  private async calcularPrecioConSnapshots(args: {
    tenantId: string;
    productoId: string;
    clienteId?: string;
    costoUnitario: number;
    costoSinMargenUnitario: number;
    costosPasosUnitarios?: CostosPasosPrecio;
    costosPasosPropiosTotales?: CostosPasosPrecio;
    cantidad: number;
    descuento?: { tipo: 'PORCENTAJE' | 'MONTO'; valor: number } | null;
    desgloseCostosPricingCompuesto?: NonNullable<
      CotizacionResultado['desgloseCostosPricingCompuesto']
    >;
    componentesFabricados?: ComponenteFabricadoCosteado[];
  }): Promise<{
    precioUnitario: number;
    precioTotal: number;
    precioBase: number;
    totalComisiones: number;
    totalImpuestos: number;
    margenEfectivoPct: number;
    trasladoSinMargenUnitario: number;
    precioNetoUnitario: number;
    precioBrutoUnitario: number;
    precioNetoTotal: number;
    precioBrutoTotal: number;
    descuento: {
      aplicado: boolean;
      montoUnitario: number;
      montoTotal: number;
      netoListaUnitario: number;
      netoListaTotal: number;
    };
    snapshots: {
      precioConfig: TabPrecioConfig;
      impuestos: PrecioImpuestoSnapshot[];
      comisiones: PrecioComisionSnapshot[];
      precioEspecialCliente:
        | import('../productos-servicios/precio/aplicar-precio.types').PrecioEspecialClienteSnapshot
        | null;
    };
    pricingCompuesto?: {
      version: 1;
      estrategia: 'POR_COMPONENTE' | 'MIXTO';
      bloques: BloquePrecioCompuestoOutput[];
    };
  } | null> {
    // 1. Producto y su precio standard
    const productoDb = await this.prisma.producto.findFirst({
      where: { id: args.productoId, tenantId: args.tenantId },
      select: { precioConfigJson: true, categoriaFiscal: true },
    });
    if (!productoDb?.precioConfigJson) return null;
    const precioStandard =
      productoDb.precioConfigJson as unknown as TabPrecioConfig;

    // 2. Override por cliente (si hay clienteId)
    let precioConfigEfectivo: TabPrecioConfig = precioStandard;
    let precioEspecialSnapshot:
      | import('../productos-servicios/precio/aplicar-precio.types').PrecioEspecialClienteSnapshot
      | null = null;
    if (args.clienteId) {
      const override = await this.preciosEspecialesClientes.buscarActivo(
        args.tenantId,
        args.productoId,
        args.clienteId,
      );
      if (override) {
        precioConfigEfectivo =
          override.configJson as unknown as TabPrecioConfig;
        precioEspecialSnapshot = {
          precioEspecialId: override.id,
          clienteId: override.clienteId,
          config: precioConfigEfectivo,
        };
      }
    }

    // 3. Impuestos y comisiones aplicados (con sus catálogos para snapshot).
    //    Además de los asociados al producto, entran los de alcance TENANT
    //    (IIBB, imp. al cheque): son de la empresa y aplican a toda cotización
    //    sin asociación explícita por producto.
    // Fase 2 — el IVA (POR_FUERA) se resuelve por CATEGORÍA del producto ×
    // RÉGIMEN del emisor, no por tildes por producto. Los de alcance TENANT
    // (IIBB, imp. al cheque) siguen aplicando a toda cotización sin asociación.
    const [
      comisionesAplicadas,
      comisionesTenant,
      impuestosTenant,
      ivaRows,
      configFiscal,
    ] = await Promise.all([
      this.prisma.productoComisionAplicada.findMany({
        where: { tenantId: args.tenantId, productoId: args.productoId },
        include: { comisionCatalogo: true },
        orderBy: [{ orden: 'asc' }, { createdAt: 'asc' }],
      }),
      // Comisiones de alcance TENANT (ej. pasarela de pago): aplican a toda
      // cotización sin tildar por producto. Espejo de los impuestos TENANT.
      this.prisma.productoComisionCatalogo.findMany({
        where: { tenantId: args.tenantId, alcance: 'TENANT', activo: true },
        orderBy: { nombre: 'asc' },
      }),
      this.prisma.productoImpuestoCatalogo.findMany({
        where: { tenantId: args.tenantId, alcance: 'TENANT', activo: true },
        orderBy: { nombre: 'asc' },
      }),
      this.prisma.productoImpuestoCatalogo.findMany({
        where: {
          tenantId: args.tenantId,
          alcance: 'PRODUCTO',
          traslado: 'POR_FUERA',
          activo: true,
        },
      }),
      this.prisma.configuracionFiscal.findUnique({
        where: { tenantId: args.tenantId },
        select: { condicionFiscal: true },
      }),
    ]);

    const toImpuestoSnapshot = (
      catalogo: (typeof impuestosTenant)[number],
      orden: number,
    ): PrecioImpuestoSnapshot => ({
      catalogoId: catalogo.id,
      codigo: catalogo.codigo,
      nombre: catalogo.nombre,
      porcentaje: catalogo.porcentaje,
      orden,
      baseCalculo:
        catalogo.baseCalculo === 'BRUTO_COBRADO' ? 'BRUTO_COBRADO' : 'NETO',
      traslado: catalogo.traslado === 'POR_FUERA' ? 'POR_FUERA' : 'POR_DENTRO',
      desglosarCliente: this.getDesglosarImpuestoCliente(catalogo.detalleJson),
    });

    const impuestosSnapshot: PrecioImpuestoSnapshot[] = [];
    // IVA por categoría del producto + régimen del emisor. Sólo un Responsable
    // Inscripto (RI) discrimina IVA; Monotributo/Exento no lo cobran. Un
    // producto 'exento' no lleva IVA. 'general' (default) resuelve a la fila de
    // IVA etiquetada 'general' (iva_21) ⇒ idéntico a lo que hoy se tildaba.
    // Ver docs/impuestos-modelo-latam-diseno.md.
    // Cobra el impuesto salvo que el emisor sea Monotributo/Exento. Es neutral
    // para AR (Responsable Inscripto igual cobra) y hace que los países que
    // "cobran siempre" (Chile, México, Honduras en régimen general…) anden sin
    // config extra: no marcan Monotributo/Exento ⇒ cobran. Ver
    // docs/impuestos-modelo-latam-diseno.md.
    const regimen = configFiscal?.condicionFiscal;
    const cobraIva = regimen !== 'monotributo' && regimen !== 'exento';
    const categoriaFiscal = productoDb.categoriaFiscal ?? 'general';
    if (cobraIva && categoriaFiscal !== 'exento') {
      const ivaRow = ivaRows.find(
        (r) => (r.categoriaFiscal ?? 'general') === categoriaFiscal,
      );
      if (ivaRow) impuestosSnapshot.push(toImpuestoSnapshot(ivaRow, 0));
    }
    // Merge de los TENANT no asociados explícitamente (dedupe por catálogo).
    const catalogosYaAplicados = new Set(
      impuestosSnapshot.map((i) => i.catalogoId),
    );
    for (const catalogo of impuestosTenant) {
      if (catalogosYaAplicados.has(catalogo.id)) continue;
      impuestosSnapshot.push(
        toImpuestoSnapshot(catalogo, impuestosSnapshot.length),
      );
    }
    const toComisionSnapshot = (
      catalogo: (typeof comisionesTenant)[number],
      orden: number,
    ): PrecioComisionSnapshot => ({
      catalogoId: catalogo.id,
      codigo: catalogo.codigo,
      nombre: catalogo.nombre,
      porcentaje: catalogo.porcentaje,
      orden,
      baseCalculo:
        catalogo.baseCalculo === 'BRUTO_COBRADO' ? 'BRUTO_COBRADO' : 'NETO',
    });

    const comisionesSnapshot: PrecioComisionSnapshot[] =
      comisionesAplicadas.map((ca) =>
        toComisionSnapshot(ca.comisionCatalogo, ca.orden),
      );
    // Merge de las comisiones TENANT (ej. pasarela de pago) no asociadas
    // explícitamente al producto (dedupe por catálogo). Espejo de impuestos.
    const comisionesYaAplicadas = new Set(
      comisionesSnapshot.map((c) => c.catalogoId),
    );
    for (const catalogo of comisionesTenant) {
      if (comisionesYaAplicadas.has(catalogo.id)) continue;
      comisionesSnapshot.push(
        toComisionSnapshot(catalogo, comisionesSnapshot.length),
      );
    }

    // 4. Aplicar
    // El redondeo del dinero lo decide el tenant: los decimales de su moneda
    // (0 en CLP) o directo a la unidad si eligió `redondeoPrecio: 'entero'`.
    const regional = await regionalDelTenant(this.prisma, args.tenantId);
    const decimalesPrecio =
      regional.redondeoPrecio === 'entero' ? 0 : regional.moneda.decimales;
    const asignacion = args.desgloseCostosPricingCompuesto;
    const estrategiaCompuesta = asignacion?.estrategia;
    const usarPricingCompuesto =
      estrategiaCompuesta === 'POR_COMPONENTE' ||
      estrategiaCompuesta === 'MIXTO';
    const componentesPorCodigo = new Map(
      (args.componentesFabricados ?? []).map((componente) => [
        componente.codigo,
        componente,
      ]),
    );
    const costoSinMargenPadreTotal =
      args.costoSinMargenUnitario * args.cantidad;
    const costoSinMargenHeredadoTotal =
      asignacion?.componentes.reduce((total, componente) => {
        if (!componente.incluidoEnBloqueGeneral) return total;
        return (
          total +
          (componentesPorCodigo.get(componente.codigo)?.costoSinMargenTotal ??
            0)
        );
      }, 0) ?? 0;

    const costosPasosGeneral = {
      ...(args.costosPasosPropiosTotales ?? {
        opcionales: 0,
        opcionalesSinMargen: 0,
        incluidosSinMargen: 0,
      }),
    };
    for (const componente of asignacion?.componentes ?? []) {
      if (!componente.incluidoEnBloqueGeneral) continue;
      const costeado = componentesPorCodigo.get(componente.codigo);
      const costos = costosPasosPrecio(
        costeado?.pasos ?? [],
        costeado?.componentes,
      );
      costosPasosGeneral.opcionales += costos.opcionales;
      costosPasosGeneral.opcionalesSinMargen += costos.opcionalesSinMargen;
      costosPasosGeneral.incluidosSinMargen += costos.incluidosSinMargen;
    }
    const outCompuesto = usarPricingCompuesto
      ? this.aplicarPrecio.aplicarCompuesto({
          costoTotal:
            asignacion?.costoTotalAsignado ??
            args.costoUnitario * args.cantidad,
          cantidad: args.cantidad,
          precioConfigPadre: precioConfigEfectivo,
          impuestos: impuestosSnapshot,
          comisiones: comisionesSnapshot,
          precioEspecialCliente: precioEspecialSnapshot ?? undefined,
          descuento: args.descuento ?? null,
          decimalesPrecio,
          bloques: [
            {
              codigo: 'GENERAL',
              costosPasosTotales: costosPasosGeneral,
              nombre: 'Trabajo propio y componentes heredados',
              costoTotal: asignacion?.bloqueGeneral.costoTotal ?? 0,
              costoSinMargenTotal:
                costoSinMargenPadreTotal + costoSinMargenHeredadoTotal,
              cantidad: args.cantidad,
              precioConfig: precioConfigEfectivo,
            },
            ...(asignacion?.componentes ?? [])
              .filter((componente) => !componente.incluidoEnBloqueGeneral)
              .map((componente) => {
                const costeado = componentesPorCodigo.get(componente.codigo);
                const precioConfig = componente.politica.precioConfigSnapshot;
                if (!precioConfig) {
                  throw new BadRequestException(
                    `El componente "${componente.nombre}" no tiene una regla de precio congelada.`,
                  );
                }
                return {
                  codigo: componente.codigo,
                  costosPasosTotales: costosPasosPrecio(
                    costeado?.pasos ?? [],
                    costeado?.componentes,
                  ),
                  nombre: componente.nombre,
                  costoTotal: componente.costoTotal,
                  costoSinMargenTotal: costeado?.costoSinMargenTotal ?? 0,
                  cantidad: costeado?.cantidadComercialPricing ?? 1,
                  precioConfig,
                };
              }),
          ],
        })
      : null;
    const out =
      outCompuesto ??
      this.aplicarPrecio.aplicar({
        costoUnitario: args.costoUnitario,
        costoSinMargenUnitario: args.costoSinMargenUnitario,
        costosPasosUnitarios: args.costosPasosUnitarios,
        cantidad: args.cantidad,
        precioConfig: precioConfigEfectivo,
        impuestos: impuestosSnapshot,
        comisiones: comisionesSnapshot,
        precioEspecialCliente: precioEspecialSnapshot ?? undefined,
        descuento: args.descuento ?? null,
        decimalesPrecio,
      });

    return {
      precioUnitario: out.precioBrutoUnitario,
      precioTotal: out.precioBrutoTotal,
      precioBase: out.desglose.precioBase,
      totalComisiones: out.desglose.totalComisiones,
      totalImpuestos: out.desglose.totalImpuestos,
      margenEfectivoPct: out.desglose.margenEfectivoPct,
      trasladoSinMargenUnitario: out.desglose.trasladoSinMargenUnitario,
      precioNetoUnitario: out.precioNetoUnitario,
      precioBrutoUnitario: out.precioBrutoUnitario,
      precioNetoTotal: out.precioNetoTotal,
      precioBrutoTotal: out.precioBrutoTotal,
      descuento: out.descuento,
      snapshots: out.snapshots,
      pricingCompuesto: usarPricingCompuesto
        ? {
            version: 1,
            estrategia: estrategiaCompuesta,
            bloques: outCompuesto?.bloques ?? [],
          }
        : undefined,
    };
  }

  private resolverCantidadComercialPricing(
    producto: ProductoCargado,
    jobContext: JobContext,
    pasosEjecutados: PasoEjecutado[],
    minimoContext?: MinimoComercialContext,
  ): number {
    const context =
      minimoContext ??
      this.resolverMinimoComercialContext(
        producto,
        this.resolverCantidadComercialBase(
          producto,
          jobContext,
          pasosEjecutados,
        ),
        pasosEjecutados,
      );
    if (context.base === 'pliegos_impresos') {
      const minimo = this.getMinimoComercialCantidad(producto);
      if (
        producto.minimoComercialPolitica === 'ADVERTIR_FACTURAR_MINIMO' &&
        minimo &&
        context.cantidadReal < minimo
      ) {
        return minimo;
      }
      return context.cantidadReal;
    }
    const cantidadBase = this.resolverCantidadComercialBase(
      producto,
      jobContext,
      pasosEjecutados,
    );
    const minimo = this.getMinimoComercialCantidad(producto);
    if (
      producto.minimoComercialPolitica === 'ADVERTIR_FACTURAR_MINIMO' &&
      minimo &&
      cantidadBase < minimo
    ) {
      return minimo;
    }
    return cantidadBase;
  }

  private resolverMinimoComercialContext(
    producto: ProductoCargado,
    cantidadComercialReal: number,
    pasosEjecutados: PasoEjecutado[],
  ): MinimoComercialContext {
    const base = this.normalizarMinimoComercialBase(
      producto.minimoComercialBase,
    );
    if (
      base !== 'pliegos_impresos' ||
      producto.minimoComercialPolitica === 'NONE' ||
      !this.getMinimoComercialCantidad(producto)
    ) {
      return {
        base: 'cantidad_comercial',
        cantidadReal: cantidadComercialReal,
        unidadLabel: this.labelUnidadComercial(producto.unidadComercial),
      };
    }

    const pliegos = this.resolverPliegosImpresosDesdePasos(pasosEjecutados);
    if (!pliegos) {
      return {
        base: 'pliegos_impresos',
        cantidadReal: 0,
        unidadLabel: 'pliegos',
        error: {
          codigo: 'minimo_comercial_pliegos_sin_output',
          severidad: 'ERROR',
          mensaje:
            'El mínimo comercial está configurado por pliegos impresos, pero la ruta no publicó pliegos_impresos.',
          contexto: {
            minimoComercialBase: 'pliegos_impresos',
            outputsDisponibles: pasosEjecutados.flatMap((paso) =>
              Object.keys(paso.outputsCanonicos ?? {}),
            ),
          },
          sugerencia:
            'Usá una ruta con impresión por hoja/nesting o cambiá la base del mínimo a cantidad comercial.',
        },
      };
    }

    return {
      base: 'pliegos_impresos',
      cantidadReal: pliegos,
      unidadLabel: 'pliegos',
    };
  }

  private resolverPliegosImpresosDesdePasos(
    pasosEjecutados: PasoEjecutado[],
  ): number | null {
    for (let index = pasosEjecutados.length - 1; index >= 0; index -= 1) {
      const value = this.numeroPositivo(
        pasosEjecutados[index]?.outputsCanonicos?.pliegos_impresos,
      );
      if (value) return value;
    }
    return null;
  }

  private resolverCantidadComercialBase(
    producto: ProductoCargado,
    jobContext: JobContext,
    pasosEjecutados: PasoEjecutado[],
  ): number {
    const unidad = producto.unidadComercial?.toLowerCase();
    const cantidadFallback = this.numeroPositivo(jobContext.cantidad) ?? 1;

    if (unidad === 'm2' || unidad === 'm²') {
      return (
        this.numeroPositivo(jobContext.cantidadComercial) ??
        this.numeroPositivo(jobContext.cantidadComercialPricing) ??
        this.numeroPositivo(jobContext.piezaAreaTotalM2) ??
        this.calcularM2ComercialDesdePiezas(jobContext.piezas) ??
        this.calcularM2DesdeMedida(jobContext, producto) ??
        cantidadFallback
      );
    }

    if (
      unidad === 'metro_lineal' ||
      unidad === 'ml' ||
      unidad === 'metro lineal'
    ) {
      return (
        this.numeroPositivo(jobContext.cantidadComercial) ??
        this.numeroPositivo(jobContext.metrosLineales) ??
        this.numeroPositivo(jobContext.metroLineal) ??
        this.numeroPositivo(jobContext.ml) ??
        this.resolverMetrosLinealesDesdeNesting(pasosEjecutados) ??
        this.numeroPositivo(jobContext.cantidadComercialPricing) ??
        cantidadFallback
      );
    }

    return (
      this.numeroPositivo(jobContext.cantidadComercial) ??
      this.numeroPositivo(jobContext.cantidadComercialPricing) ??
      cantidadFallback
    );
  }

  private resolverCostoUnitarioComercial(
    costoTotalReal: number,
    cantidadComercialReal: number,
    cantidadComercialPricing: number,
  ) {
    const cantidadBase =
      cantidadComercialReal > 0
        ? cantidadComercialReal
        : cantidadComercialPricing;
    return cantidadBase > 0 ? costoTotalReal / cantidadBase : 0;
  }

  private async resolverCotizacionReferenciaMinimoComercial(args: {
    input: CotizarInput;
    producto: ProductoCargado;
    minimoContext: MinimoComercialContext;
    cantidadComercialReal: number;
    cantidadComercialPricing: number;
    omitir: boolean;
  }): Promise<CotizacionResultado | null> {
    if (args.omitir) return null;
    if (
      args.producto.minimoComercialPolitica !== 'ADVERTIR_FACTURAR_MINIMO' ||
      args.cantidadComercialPricing <= args.minimoContext.cantidadReal
    ) {
      return null;
    }

    const jobContextReferencia = this.crearJobContextReferenciaMinimoComercial(
      args.input.jobContext,
      args.producto,
      args.cantidadComercialReal,
      args.cantidadComercialPricing,
      args.minimoContext,
    );
    const resultado = await this.cotizar(
      {
        ...args.input,
        jobContext: jobContextReferencia,
      },
      { omitirPrecioReferenciaMinimo: true, calculoInterno: true },
    );

    if (!resultado.exitoso || !resultado.cotizacion) return null;
    return resultado.cotizacion;
  }

  private crearJobContextReferenciaMinimoComercial(
    jobContext: JobContext,
    producto: ProductoCargado,
    cantidadComercialReal: number,
    cantidadComercialPricing: number,
    minimoContext?: MinimoComercialContext,
  ): JobContext {
    const next = JSON.parse(JSON.stringify(jobContext)) as JobContext;
    const unidad = producto.unidadComercial?.toLowerCase();
    const minimoBase = minimoContext?.base ?? 'cantidad_comercial';
    const ratioBase =
      minimoBase === 'pliegos_impresos'
        ? (minimoContext?.cantidadReal ?? 0)
        : cantidadComercialReal;
    const ratio = ratioBase > 0 ? cantidadComercialPricing / ratioBase : 1;

    if (minimoBase === 'pliegos_impresos') {
      next.cantidad = Math.max(1, Math.ceil(cantidadComercialPricing));
      next.cantidadComercial = next.cantidad;
      next.cantidadComercialPricing = next.cantidad;
      delete next.piezas;
      delete next.medidaCustomMm;
      delete next.piezaAreaTotalM2;
      delete next.metrosLineales;
      delete next.metroLineal;
      delete next.ml;
      return next;
    }

    if (unidad === 'm2' || unidad === 'm²') {
      next.cantidadComercial = cantidadComercialPricing;
      next.cantidadComercialPricing = cantidadComercialPricing;
      next.piezaAreaTotalM2 = cantidadComercialPricing;
    } else if (
      unidad === 'metro_lineal' ||
      unidad === 'ml' ||
      unidad === 'metro lineal'
    ) {
      next.cantidadComercial = cantidadComercialPricing;
      next.cantidadComercialPricing = cantidadComercialPricing;
      next.metrosLineales = cantidadComercialPricing;
      next.metroLineal = cantidadComercialPricing;
      next.ml = cantidadComercialPricing;
    } else {
      next.cantidad = cantidadComercialPricing;
      next.cantidadComercial = cantidadComercialPricing;
      next.cantidadComercialPricing = cantidadComercialPricing;
    }

    if (next.piezas?.length) {
      next.piezas = next.piezas.map((pieza) => ({
        ...pieza,
        cantidad: Math.max(1, Math.round(pieza.cantidad * ratio)),
      }));
    }

    return next;
  }

  private getMinimoComercialCantidad(producto: ProductoCargado) {
    const minimo = Number(producto.minimoComercialCantidad ?? 0);
    return Number.isFinite(minimo) && minimo > 0 ? minimo : null;
  }

  private validarMinimoComercial(
    producto: ProductoCargado,
    minimoContext: MinimoComercialContext,
  ): ErrorMotor | null {
    if (producto.minimoComercialPolitica !== 'BLOQUEAR') return null;
    const minimo = this.getMinimoComercialCantidad(producto);
    if (!minimo || minimoContext.cantidadReal >= minimo) return null;
    return {
      codigo: 'minimo_comercial_no_alcanzado',
      severidad: 'ERROR',
      mensaje: `La cantidad (${this.formatCantidadComercial(
        minimoContext.cantidadReal,
      )}) es menor al mínimo requerido (${this.formatCantidadComercial(
        minimo,
      )} ${minimoContext.unidadLabel}).`,
      contexto: {
        cantidadComercialReal: minimoContext.cantidadReal,
        minimoComercialCantidad: minimo,
        minimoComercialPolitica: producto.minimoComercialPolitica,
        minimoComercialBase: minimoContext.base,
        unidadComercial: producto.unidadComercial,
        unidadMinimo: minimoContext.unidadLabel,
      },
      sugerencia:
        'Aumentá la cantidad o ajustá el mínimo comercial del producto.',
    };
  }

  private buildMinimoComercialAplicado(
    producto: ProductoCargado,
    minimoContext: MinimoComercialContext,
    cantidadComercialPricing: number,
  ): CotizacionResultado['minimoComercialAplicado'] {
    const minimo = this.getMinimoComercialCantidad(producto);
    if (producto.minimoComercialPolitica === 'NONE' || !minimo) return null;
    return {
      base: minimoContext.base,
      cantidadMinima: minimo,
      cantidadReal: minimoContext.cantidadReal,
      cantidadPricing: cantidadComercialPricing,
      aplicado:
        producto.minimoComercialPolitica === 'ADVERTIR_FACTURAR_MINIMO' &&
        cantidadComercialPricing > minimoContext.cantidadReal,
      unidadLabel: minimoContext.unidadLabel,
      politica: producto.minimoComercialPolitica,
    };
  }

  private normalizarMinimoComercialBase(
    base: string | null | undefined,
  ): MinimoComercialBase {
    return base === 'pliegos_impresos'
      ? 'pliegos_impresos'
      : 'cantidad_comercial';
  }

  private formatCantidadComercial(value: number) {
    return Number.isInteger(value) ? String(value) : value.toFixed(4);
  }

  private labelUnidadComercial(unidad: string) {
    if (unidad === 'm2') return 'm²';
    if (unidad === 'metro_lineal') return 'ml';
    return 'u.';
  }

  private resolverMetrosLinealesDesdeNesting(
    pasosEjecutados: PasoEjecutado[],
  ): number | undefined {
    for (const paso of pasosEjecutados) {
      const nesting = paso.nestingResult;
      if (nesting?.unidad !== 'm_lineales') continue;
      const cantidad = this.numeroPositivo(nesting.cantidadCalculada);
      if (cantidad) return cantidad;
    }
    return undefined;
  }

  private calcularM2ComercialDesdePiezas(
    piezas: JobContext['piezas'],
  ): number | undefined {
    if (!Array.isArray(piezas) || piezas.length === 0) return undefined;
    const total = piezas.reduce((acc, pieza) => {
      const cantidad = this.numeroPositivo(pieza.cantidad) ?? 0;
      const anchoMm = this.numeroPositivo(pieza.anchoMm) ?? 0;
      const altoMm = this.numeroPositivo(pieza.altoMm) ?? 0;
      return acc + (cantidad * anchoMm * altoMm) / 1_000_000;
    }, 0);
    return total > 0 ? total : undefined;
  }

  private calcularM2DesdeMedida(
    jobContext: JobContext,
    producto: ProductoCargado,
  ): number | undefined {
    const medida = jobContext.medidaCustomMm;
    const anchoMm =
      this.numeroPositivo(medida?.anchoMm) ??
      this.numeroPositivo(producto.medidaDefaultAnchoMm);
    const altoMm =
      this.numeroPositivo(medida?.altoMm) ??
      this.numeroPositivo(producto.medidaDefaultAltoMm);
    const cantidad = this.numeroPositivo(jobContext.cantidad) ?? 0;
    if (!anchoMm || !altoMm || !cantidad) return undefined;
    return (cantidad * anchoMm * altoMm) / 1_000_000;
  }

  private numeroPositivo(value: unknown): number | undefined {
    const n = typeof value === 'number' ? value : Number(value);
    return Number.isFinite(n) && n > 0 ? n : undefined;
  }

  private asRecord(value: unknown): Record<string, unknown> {
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : {};
  }

  private getDesglosarImpuestoCliente(detalleJson: unknown): boolean {
    const detalle = this.asRecord(detalleJson);
    const value =
      detalle.desglosarCliente ??
      detalle.mostrarCliente ??
      detalle.visibleCliente ??
      true;
    return value !== false;
  }

  /**
   * Deja el gramaje del sustrato principal en el JobContext, que es de donde
   * lo leen los escalones de perfil (guillotina e impresión láser).
   *
   * Contempla las dos formas de llegar al material: el que está fijado en la
   * ruta (HARDCODED) y el que elige el comercial al cotizar. Sin la segunda,
   * un producto cuyo papel se elige en la cotización dejaba el contexto sin
   * gramaje y los escalones no actuaban —el motor se quedaba con el primer
   * perfil, en silencio—.
   */
  private async enriquecerJobContextConGramajePrincipal(
    tenantId: string,
    producto: ProductoCargado,
    jobContext: JobContext,
  ) {
    const ctx = jobContext as Record<string, unknown>;
    if (
      this.numeroPositivo(ctx.gramajeMaterialGr ?? ctx.gramajeGr ?? ctx.gramaje)
    ) {
      return;
    }

    const leerGramaje = (atributos: unknown) => {
      const attrs = this.asRecord(atributos);
      return this.numeroPositivo(
        attrs.gramajeGr ?? attrs.gramaje ?? attrs.gramaje_g_m2,
      );
    };
    const anotar = (gramaje: number) => {
      ctx.gramajeMaterialGr = gramaje;
      ctx.gramajeGr = gramaje;
    };

    for (const paso of producto.pasos) {
      for (const slot of paso.slots) {
        if (slot.slotCodigo !== 'sustrato_principal') continue;

        if (slot.modoSeleccion === 'HARDCODED') {
          const gramaje = leerGramaje(
            slot.materialVariante?.atributosVarianteJson,
          );
          if (gramaje) {
            anotar(gramaje);
            return;
          }
          continue;
        }

        // El comercial eligió el papel en la cotización: se carga esa
        // variante para leerle el gramaje. Sólo se acepta si es uno de los
        // candidatos declarados, igual que en resolverMaterialSlot.
        const eleccion = this.getEleccionMaterialComercial(
          slot,
          jobContext,
          paso,
        );
        if (!eleccion) continue;
        if (!this.getSlotCandidatoVarianteIds(slot).includes(eleccion))
          continue;
        const variante = await this.cargarVariantePorId(tenantId, eleccion);
        const gramaje = leerGramaje(variante?.atributosVarianteJson);
        if (gramaje) {
          anotar(gramaje);
          return;
        }
      }
    }
  }

  private enriquecerJobContextConTecnologias(
    pasos: PasoCargado[],
    jobContext: JobContext,
  ) {
    const ctx = jobContext as Record<string, unknown>;
    const tecnologias = new Set<string>();
    for (const paso of pasos) {
      // Quién hace el paso: variable de regla ("Si <Quién hace el paso> de
      // <Paso> es proveedor/empresa"). Sale de la config estática del paso.
      const quienHace = paso.tercerizado ? 'proveedor' : 'empresa';
      ctx[`quienHace_${paso.configPasoId}`] = quienHace;
      ctx[`quienHace_${paso.rutaPasoId}`] = quienHace;

      // Tecnología: en un paso interno sale de la máquina resuelta; en uno
      // tercerizado, de lo que declaró el modelador en la config (sólo
      // familias de impresión la cargan).
      let tecnologia: string | null = null;
      if (paso.tercerizado) {
        const configTerc = (paso.tercerizadoConfigJson ?? {}) as Record<
          string,
          unknown
        >;
        tecnologia =
          typeof configTerc.tecnologia === 'string' && configTerc.tecnologia
            ? configTerc.tecnologia
            : null;
        if (tecnologia) {
          ctx[`tecnologia_${paso.configPasoId}`] = tecnologia;
          ctx[`tecnologia_${paso.rutaPasoId}`] = tecnologia;
        }
      } else {
        const pasoConMaquina = this.resolverMaquinaM2(paso, jobContext);
        tecnologia = this.resolverTecnologiaMaquina(pasoConMaquina.maquina);
        if (tecnologia) {
          ctx[`tecnologia_${pasoConMaquina.configPasoId}`] = tecnologia;
          ctx[`tecnologia_${pasoConMaquina.rutaPasoId}`] = tecnologia;
        }
      }
      if (!tecnologia) continue;
      tecnologias.add(tecnologia);
    }
    if (tecnologias.size === 1) {
      ctx.tecnologia = Array.from(tecnologias)[0];
    }
    if (tecnologias.size > 0) {
      ctx.tecnologiasPorPaso = Object.fromEntries(
        Object.entries(ctx).filter(
          ([key, value]) =>
            key.startsWith('tecnologia_') && typeof value === 'string',
        ),
      );
    }
  }

  /** Las decisiones explícitas del comercial nunca se sustituyen por defaults. */
  private validarSeleccionesExplicitas(
    pasos: PasoCargado[],
    jobContext: JobContext,
  ): ErrorMotor[] {
    const errores: ErrorMotor[] = [];
    const ctx = jobContext as Record<string, unknown>;

    for (const paso of pasos) {
      const maquinaRaw =
        ctx[`maquinaSeleccionada_${paso.configPasoId}`] ??
        ctx[`maquinaSeleccionada_${paso.rutaPasoId}`];
      const maquinaId =
        typeof maquinaRaw === 'string' && maquinaRaw.trim()
          ? maquinaRaw.trim()
          : null;
      const candidatas = paso.maquinasCandidatas ?? [];
      let maquinaActiva = paso.maquina;
      let perfilesActivos = paso.perfilesDisponibles ?? [];

      if (maquinaId) {
        const candidata = candidatas.find(
          (item) => item.id === maquinaId || item.maquinaId === maquinaId,
        );
        if (candidatas.length > 0 && candidata) {
          const compatibles = this.filtrarPerfilesCompatibles(
            paso.familiaCodigo,
            candidata.perfilesOperativos,
          );
          if (compatibles.length === 0) {
            errores.push(
              this.errorSeleccionExplicita(
                paso,
                'maquina_explicita_sin_perfil_compatible',
                `La máquina elegida para el paso ${paso.rutaPasoOrden} no tiene perfiles activos compatibles.`,
                { maquinaId },
              ),
            );
          } else {
            maquinaActiva = candidata.maquina;
            perfilesActivos = compatibles;
          }
        } else if (paso.maquina?.id !== maquinaId) {
          errores.push(
            this.errorSeleccionExplicita(
              paso,
              'maquina_explicita_invalida',
              `La máquina elegida para el paso ${paso.rutaPasoOrden} no pertenece a sus candidatas activas.`,
              { maquinaId },
            ),
          );
        }
      }

      const pasoActivo = this.resolverMaquinaM2(paso, jobContext);
      const perfilNivelId = perfilIdDelNivel(pasoActivo, ctx);
      if (perfilNivelId && this.evaluarActivacion(paso, jobContext).activado) {
        const valido =
          !usaProcesamientoCorte(pasoActivo) &&
          this.filtrarPerfilesCompatibles(
            pasoActivo.familiaCodigo,
            pasoActivo.perfilesDisponibles,
          ).some(
            (p) =>
              p.id === perfilNivelId &&
              p.activo !== false &&
              !(
                p.detalleJson &&
                typeof p.detalleJson === 'object' &&
                'procesamientoCorteVersion' in p.detalleJson
              ),
          );
        if (!valido)
          errores.push(
            this.errorSeleccionExplicita(
              paso,
              'perfil_nivel_invalido',
              'El perfil del nivel no está disponible para esta máquina y modalidad. Revisá Niveles del paso.',
              {
                perfilId: perfilNivelId,
                maquinaId: pasoActivo.maquina?.id ?? null,
              },
            ),
          );
      }
      const perfilRaw = perfilNivelId
        ? null
        : (ctx[`perfilSeleccionado_${paso.configPasoId}`] ??
          ctx[`perfilSeleccionado_${paso.rutaPasoId}`]);
      const perfilId =
        typeof perfilRaw === 'string' && perfilRaw.trim()
          ? perfilRaw.trim()
          : null;
      if (perfilId) {
        const compatibles = this.filtrarPerfilesCompatibles(
          paso.familiaCodigo,
          perfilesActivos,
        );
        if (!compatibles.some((perfil) => perfil.id === perfilId)) {
          errores.push(
            this.errorSeleccionExplicita(
              paso,
              'perfil_explicito_invalido',
              `El perfil elegido para el paso ${paso.rutaPasoOrden} no está activo o no pertenece a la máquina seleccionada.`,
              { perfilId, maquinaId: maquinaActiva?.id ?? null },
            ),
          );
        }
      }
    }

    return errores;
  }

  private errorSeleccionExplicita(
    paso: PasoCargado,
    codigo: string,
    mensaje: string,
    contexto: Record<string, unknown>,
  ): ErrorMotor {
    return {
      codigo,
      severidad: 'ERROR',
      mensaje,
      rutaPasoId: paso.rutaPasoId,
      rutaPasoOrden: paso.rutaPasoOrden,
      familiaCodigo: paso.familiaCodigo,
      contexto,
      sugerencia:
        'Actualizar la selección con una opción activa disponible para este paso.',
    };
  }

  private resolverTecnologiaMaquina(
    maquina: PasoCargado['maquina'] | undefined,
  ) {
    if (!maquina) return null;
    const params = maquina.parametrosTecnicosJson ?? {};
    const raw =
      typeof params.tecnologia === 'string' && params.tecnologia.trim()
        ? params.tecnologia
        : typeof params.tecnologiaMaquina === 'string' &&
            params.tecnologiaMaquina.trim()
          ? params.tecnologiaMaquina
          : null;
    const normalized = raw ? this.normalizarTecnologiaMaquina(raw) : null;
    if (normalized) return normalized;
    return this.tecnologiaPorPlantilla(maquina.plantilla);
  }

  private normalizarTecnologiaMaquina(value: string) {
    const normalized = value
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\s-]+/g, '_');
    if (normalized === 'solvente') return 'eco_solvente';
    if (normalized === 'eco_solvente') return 'eco_solvente';
    if (normalized === 'ultravioleta') return 'uv';
    if (normalized === 'latex') return 'latex';
    if (normalized === 'laser') return 'laser';
    if (normalized === 'sublimacion') return 'sublimacion';
    if (normalized === 'dtf_textil') return 'dtf_textil';
    if (normalized === 'dtf_uv') return 'dtf_uv';
    if (normalized === 'inkjet') return 'inkjet';
    if (
      normalized === 'fotoduplicacion' ||
      normalized === 'fotoduplicadora' ||
      normalized === 'duplicadora' ||
      normalized === 'duplicadora_digital'
    ) {
      return 'fotoduplicacion';
    }
    if (normalized === 'uv') return 'uv';
    return normalized || null;
  }

  private tecnologiaPorPlantilla(plantilla: string | undefined) {
    const normalized = plantilla?.toLowerCase();
    if (!normalized) return null;
    if (normalized === 'impresora_laser') return 'laser';
    if (normalized === 'duplicadora_digital') return 'fotoduplicacion';
    // Los plotters CAD son siempre inkjet (tecnología fija por plantilla).
    if (normalized === 'plotter_cad') return 'inkjet';
    return null;
  }

  // ============================================================================
  // EJECUCIÓN DE UN PASO (sub-tareas a-i — versión MVP)
  // ============================================================================

  /** Devuelve el período actual en formato 'YYYY-MM'. */
  private getPeriodoActual(): string {
    const ahora = new Date();
    const yyyy = ahora.getFullYear();
    const mm = String(ahora.getMonth() + 1).padStart(2, '0');
    return `${yyyy}-${mm}`;
  }

  /**
   * Costo de un paso tercerizado (lo compra un proveedor). No consume máquina ni
   * tiempo interno; el motor lo suma como cualquier paso. Delega el costeo al
   * módulo puro `tercerizado-costo`. docs/productos-tercerizados-diseno.md §5.
   */
  /**
   * Etiquetas (eje→valor) de los atributos elegidos de un paso tercerizado con
   * matriz, para mostrarlos en Especificaciones. Excluye el eje `cantidad` (ya
   * se ve en la cantidad del ítem). Usa las etiquetas del config; cae al valor
   * crudo si falta.
   */
  private etiquetasEjesTercerizado(
    config: Record<string, unknown>,
    seleccion: Record<string, unknown>,
  ): Array<{ eje: string; valor: string }> {
    const ejes = Array.isArray(config.ejes)
      ? (config.ejes as Array<Record<string, unknown>>)
      : [];
    const filas: Array<{ eje: string; valor: string }> = [];
    for (const eje of ejes) {
      const clave = typeof eje.clave === 'string' ? eje.clave : '';
      if (!clave || clave === 'cantidad') continue;
      const valorClave = seleccion[clave];
      if (valorClave == null || valorClave === '') continue;
      const valores = Array.isArray(eje.valores)
        ? (eje.valores as Array<Record<string, unknown>>)
        : [];
      const match = valores.find((v) => v.clave === valorClave);
      filas.push({
        eje: (typeof eje.label === 'string' && eje.label) || clave,
        valor:
          (match && typeof match.label === 'string' && match.label) ||
          textoPrimitivo(valorClave),
      });
    }
    return filas;
  }

  /**
   * Promueve al JobContext la geometría que el derivador declara en
   * `publicaCanon` (claveJobContext ← clave de la `traza`), para que los pasos
   * siguientes la lean con prioridad sobre la medida exterior — mismo patrón
   * que `piezasVisibles`. Ola #2, docs/estructura-bastidor-outputs-diseno.md §4.
   */
  private promoverCanonDerivador(
    jobContext: JobContext,
    derivadorDecl: { publicaCanon?: Record<string, string> } | undefined,
    derivacion: ResultadoDerivador | null,
  ): void {
    const mapa = derivadorDecl?.publicaCanon;
    if (!mapa || !derivacion?.traza) return;
    const ctx = jobContext as Record<string, unknown>;
    for (const [claveCtx, claveTraza] of Object.entries(mapa)) {
      const valor = derivacion.traza[claveTraza];
      if (valor !== undefined && valor !== null) ctx[claveCtx] = valor;
    }
  }

  private async ejecutarPasoTercerizado(
    tenantId: string,
    paso: PasoCargado,
    jobContext: JobContext,
    errores: ErrorMotor[],
  ): Promise<PasoEjecutado> {
    const config = (paso.tercerizadoConfigJson ?? {}) as Record<
      string,
      unknown
    >;
    const familia = resolverFamilia(paso.familiaCodigo);

    // DERIVADOR GEOMÉTRICO — la geometría del trabajo existe aunque el paso
    // lo haga un proveedor: el guard del bucle exige la derivación, los pasos
    // siguientes heredan sus outputs (pintura_m2, cenefa_m2…) y el visor 3D
    // dibuja la estructura cotizada. Mismo bloque que la rama interna.
    if (familia?.derivador) {
      let materialDerivador: {
        atributosVarianteJson?: Record<string, unknown> | null;
      } | null = null;
      if (familia.derivador.materialSlot) {
        const slotDeclarado =
          paso.slots.find(
            (sl) => sl.slotCodigo === familia.derivador?.materialSlot,
          ) ?? null;
        materialDerivador = slotDeclarado
          ? await this.resolverMaterialSlot(
              tenantId,
              slotDeclarado,
              jobContext,
              paso,
            )
          : null;
      }
      const derivacionPaso = runDerivador(
        familia.derivador.codigo,
        jobContext,
        this.paramsEfectivosDelPaso(paso, jobContext),
        materialDerivador?.atributosVarianteJson ?? null,
      );
      derivacionesDelJobContext(jobContext)[paso.configPasoId] = derivacionPaso;
      this.promoverCanonDerivador(
        jobContext,
        familia.derivador,
        derivacionPaso,
      );
    }
    const seleccionMatriz =
      ((jobContext as Record<string, unknown>)[
        `tercerizado_${paso.configPasoId}`
      ] as Record<string, unknown>) ?? {};
    const base = {
      rutaPasoId: paso.rutaPasoId,
      rutaPasoOrden: paso.rutaPasoOrden,
      familiaCodigo: paso.familiaCodigo,
      nombreVisible: paso.nombreVisible,
      configPasoId: paso.configPasoId,
      activado: true,
      tercerizado: true,
      proveedorId: paso.proveedorId ?? null,
      plazoProveedorDias: paso.plazoProveedorDias ?? null,
      tecnologiaTercerizado:
        typeof config.tecnologia === 'string' ? config.tecnologia : null,
      tercerizadoEtiquetas: this.etiquetasEjesTercerizado(
        config,
        seleccionMatriz,
      ),
    };
    const resultado = resolverCostoTercerizado({
      fuente: paso.fuenteCostoTercerizado ?? '',
      config,
      magnitudes: {
        area_m2: jobContext.piezaAreaTotalM2,
        perimetro_ml: jobContext.piezaPerimetroTotalM,
        ml: jobContext.metrosLineales ?? jobContext.ml,
        cantidad: jobContext.cantidad ?? jobContext.cantidadComercial,
      },
      seleccionMatriz,
      entradas: paso.tercerizadoEntradas ?? [],
      // Fuente `manual`: la cotización del proveedor para ESTE trabajo viaja
      // en el jobContext (la carga el comercial en el sheet, o la IA).
      costoManual: Number(
        (jobContext as Record<string, unknown>)[
          `tercerizadoCostoManual_${paso.configPasoId}`
        ],
      ),
    });
    if (!resultado.ok) {
      errores.push({
        codigo: resultado.codigo ?? 'tercerizado_no_resoluble',
        severidad: 'ERROR',
        mensaje: resultado.error,
        sugerencia: resultado.sugerencia,
        rutaPasoId: paso.rutaPasoId,
        rutaPasoOrden: paso.rutaPasoOrden,
        familiaCodigo: paso.familiaCodigo,
        contexto: {
          configPasoId: paso.configPasoId,
          fuente: paso.fuenteCostoTercerizado,
        },
      });
      return { ...base, costoTotal: 0 };
    }

    // MATERIALES PROPIOS — el proveedor pone la mano de obra pero el material
    // sale de NUESTRO inventario (config.materialesPropios): los slots del
    // paso se resuelven como en un paso interno y viajan en `materiales`.
    // El costoTotal del paso SUMA proveedor + materiales (es lo que cuesta el
    // paso completo); el compositor evita el doble conteo restando los
    // materiales al armar el bucket `tercerizadoTotal`.
    let materiales: PasoEjecutado['materiales'];
    if (config.materialesPropios === true && paso.slots.length > 0) {
      materiales = await this.calcularMateriales(
        tenantId,
        paso,
        jobContext,
        null,
        errores,
        null,
      );
    }

    // OUTPUTS CANÓNICOS — el paso publica sus drivers geométricos igual que
    // uno interno (ml_estructura, cenefa_m2, pintura_m2…): los pasos
    // siguientes heredan de ahí sin importar quién lo fabrica.
    const cantidadEfectiva = this.resolverCantidad(
      paso,
      jobContext,
      null,
      null,
    );
    const outputsCanonicos = calcularOutputsCanonicos(familia, {
      paso,
      jobContext,
      materiales,
      nestingDispatch: null,
      cantidadEfectiva,
    });
    const capacidades = capacidadesEmitidas({
      outputsCanonicos,
      cantidadEfectiva,
    });
    const estructuraBastidor = derivacionesDelJobContext(jobContext)[
      paso.configPasoId
    ]?.traza?.estructura as EstructuraBastidorEjecutada | undefined;

    const materialesCosto =
      materiales?.reduce((acc, mat) => acc + mat.costoTotal, 0) ?? 0;

    return {
      ...base,
      ...(materiales?.length ? { materiales } : {}),
      costoTotal: resultado.costo + materialesCosto,
      tercerizadoDetalle: resultado.detalle,
      outputsCanonicos,
      capacidades,
      estructuraBastidor,
      iluminacionTira: derivacionesDelJobContext(jobContext)[paso.configPasoId]?.traza?.iluminacionTira as PasoEjecutado['iluminacionTira'],
      iluminacionTubos: derivacionesDelJobContext(jobContext)[paso.configPasoId]?.traza?.iluminacionTubos as PasoEjecutado['iluminacionTubos'],
    };
  }

  /** Planifica hacia adelante sin ejecutar pasos ni alterar el orden de
   * producción: la impresión debe caber en las máquinas que la van a cortar. */
  private async resolverCortesDelLayout(
    impresion: PasoCargado,
    posteriores: PasoCargado[],
    ctx: JobContext,
    material: Awaited<
      ReturnType<MotorUniversalService['resolverMaterialSlot']>
    >,
    tenantId: string,
  ): Promise<PasoCargado[]> {
    if (impresion.familiaCodigo !== 'impresion_por_area') return [];
    const origenes = new Set([impresion.rutaPasoId]);
    const cortes: PasoCargado[] = [];
    for (const original of posteriores) {
      let paso = aplicarNivelAlPaso(original, ctx as Record<string, unknown>);
      if (!this.evaluarActivacion(paso, ctx).activado) continue;
      // Otra impresión publicará un layout nuevo para los siguientes pasos.
      if (this.esPasoImpresion(paso)) break;
      const slot = paso.slots.find(
        (s) => s.slotCodigo === 'sustrato_corte' || s.slotRol === 'SUSTRATO',
      );
      const hereda =
        slot?.modoSeleccion === 'HEREDA_DE_PASO' &&
        Boolean(
          slot.heredaDeRutaPasoId && origenes.has(slot.heredaDeRutaPasoId),
        );
      if (hereda) origenes.add(paso.rutaPasoId);
      const estrategia =
        resolverFamilia(paso.familiaCodigo)?.nestingConfig?.estrategia;
      // El plotter también recibe el acomodo del material sin impresión.
      // Un sustrato propio del plotter no comparte ese rollo; las hojas
      // conservan su circuito de pliegos, sin imponer márgenes de rollo.
      const comparteRollo =
        estrategia === 'corte_rollo' &&
        esSustratoRollo(material) &&
        (!slot || hereda);
      const compartePlaca =
        estrategia === 'irregular_placa' &&
        (debeEjecutarNestingVectorial(paso, ctx) ||
          debeEjecutarNestingRectangularCorte(paso, ctx));
      if (paso.tercerizado || !(comparteRollo || compartePlaca)) continue;
      // Las recetas existentes pueden elegir la misma variante en ambos
      // pasos sin HEREDA_DE_PASO. También comparten placa y registro.
      if (slot && !hereda) {
        const materialCorte = await this.resolverMaterialSlot(
          tenantId,
          slot,
          ctx,
          paso,
        );
        if (!material || materialCorte?.id !== material.id) continue;
      }
      paso = this.resolverMaquinaM2(paso, ctx);
      if (usaProcesamientoCorte(paso)) {
        try {
          const preparacion = prepararProcesamientoCorte(paso, ctx, material);
          paso = {
            ...paso,
            perfil: preparacion.perfiles.CORTE_COMPLETO as NonNullable<
              PasoCargado['perfil']
            >,
          };
        } catch (error) {
          throw new NestingIrregularError(
            error instanceof Error
              ? error.message
              : 'Revisá las operaciones de la cortadora.',
          );
        }
      } else {
        const attrs = material?.atributosVarianteJson ?? {};
        const perfil = this.resolverPerfil(paso, ctx, {
          materiaPrimaId: material?.materiaPrimaId,
          canonicalMaterialKey: material?.canonicalMaterialKey,
          espesorMm: this.numeroPositivo(
            attrs.espesorMm ?? attrs.espesor_mm ?? attrs.espesor,
          ),
        });
        if (perfil) paso = { ...paso, perfil };
      }
      cortes.push(paso);
    }
    return cortes;
  }

  private async ejecutarPaso(
    tenantId: string,
    pasoBase: PasoCargado,
    jobContext: JobContext,
    errores: ErrorMotor[],
    tarifasMap: Map<string, unknown>,
    periodo: string,
    outputsAcumulados: Set<string> = new Set(),
    pasosPosteriores: PasoCargado[] = [],
  ): Promise<PasoEjecutado> {
    const stock = contextoStockCotizacion.getStore();
    let paso = pasoBase;
    const decisiones = new Map<
      string,
      NonNullable<MaterialEjecutado['seleccionStock']>
    >();
    if (stock && this.evaluarActivacion(paso, jobContext).activado) {
      for (const slot of pasoBase.slots) {
        const politica = slot.politicaStock ?? 'TODAS';
        if (
          slot.modoSeleccion !== 'MOTOR_ELIGE_AUTO' ||
          politica === 'TODAS' ||
          this.getEleccionMaterialComercial(slot, jobContext, paso)
        )
          continue;
        if (stock.inicioSinStock) {
          // Conserva la política en el cálculo guardado: si se apaga el modo
          // antes de emitir, se vuelve a comprobar el stock estricto.
          decisiones.set(slot.slotCodigo, {
            politica,
            estado: 'sin_verificar_inicio',
            alternativas: [],
          });
          continue;
        }
        if (
          !(await this.capacidadesPlan.puedeOperar(
            tenantId,
            'existencias',
          ))
        ) {
          errores.push({
            codigo: 'seleccion_stock_no_disponible',
            severidad: 'ERROR',
            mensaje:
              'Este material está configurado para elegir según stock, pero la empresa no tiene existencias habilitadas.',
            sugerencia:
              'Habilitá existencias o configurá Considerar todas en el material del paso.',
            rutaPasoId: paso.rutaPasoId,
          });
          return this.pasoAbortado(paso);
        }
        const evaluados: Array<{
          id: string;
          libre: number;
          necesario: number | null;
          unidad: string | null;
          alcanza: boolean;
        }> = [];
        const erroresEvaluacion: ErrorMotor[] = [];
        for (const id of this.getSlotCandidatoVarianteIds(slot)) {
          const variante = await this.cargarVariantePorId(tenantId, id);
          if (!variante) continue;
          const filtro = slot.criterioFiltroCampo;
          const valor = filtro
            ? (jobContext as Record<string, unknown>)[filtro]
            : undefined;
          if (
            filtro &&
            valor != null &&
            valor !== '' &&
            textoPrimitivo(variante.atributosVarianteJson?.[filtro]) !==
              textoPrimitivo(valor)
          )
            continue;
          const prueba = {
            ...paso,
            slots: paso.slots.map((s) =>
              s.slotCodigo !== slot.slotCodigo
                ? s
                : {
                    ...s,
                    candidatos: s.candidatos.map((c) => ({
                      ...c,
                      defaultVarianteId:
                        c.defaultVarianteId === id ? id : null,
                      variantes: c.variantes.filter(
                        (v) => v.varianteId === id,
                      ),
                    })),
                  },
            ),
          };
          const issues: ErrorMotor[] = [];
          const resultado = await this.ejecutarPasoBase(
            tenantId,
            prueba,
            JSON.parse(JSON.stringify(jobContext)) as JobContext,
            issues,
            tarifasMap,
            periodo,
            new Set(outputsAcumulados),
            pasosPosteriores,
          );
          if (
            issues.some((e) => e.severidad === 'ERROR') ||
            !resultado.activado
          ) {
            erroresEvaluacion.push(...issues);
            continue;
          }
          evaluados.push({
            id,
            ...(await stock.evaluar([resultado], id)),
          });
        }
        if (
          !evaluados.length &&
          erroresEvaluacion.some((e) => e.severidad === 'ERROR')
        ) {
          errores.push(...erroresEvaluacion);
          return this.pasoAbortado(paso);
        }
        const disponibles = evaluados.filter((e) => e.alcanza);
        if (
          !disponibles.length &&
          politica === 'SOLO_DISPONIBLES' &&
          stock.componentes === 0
        ) {
          // La recomendación usa el mismo criterio de la elección automática,
          // sólo entre alternativas que ya superaron la evaluación técnica.
          const viables = new Set(evaluados.map((e) => e.id));
          const slotRecomendacion = {
            ...slot,
            candidatos: slot.candidatos.map((c) => ({
              ...c,
              defaultVarianteId: c.defaultVarianteId && viables.has(c.defaultVarianteId)
                ? c.defaultVarianteId : null,
              variantes: c.variantes.filter((v) => viables.has(v.varianteId)),
            })),
          };
          const recomendado = await this.resolverMaterialSlot(
            tenantId, slotRecomendacion,
            JSON.parse(JSON.stringify(jobContext)) as JobContext, paso,
          );
          errores.push({
            codigo: 'material_auto_sin_stock_suficiente',
            severidad: 'ERROR',
            mensaje: `No hay stock libre suficiente para ${slot.slotNombre ?? slot.slotCodigo.replace(/_/g, ' ')}.`,
            sugerencia:
              'Elegí explícitamente un material para cotizar con reposición, o revisá la disponibilidad y la política del producto.',
            rutaPasoId: paso.rutaPasoId,
            contexto: {
              configPasoId: paso.configPasoId,
              slotCodigo: slot.slotCodigo,
              recomendadoVarianteId: recomendado?.id ?? null,
              alternativas: evaluados,
            },
          });
          return this.pasoAbortado(paso);
        }
        if (disponibles.length) {
          const ids = new Set(disponibles.map((e) => e.id));
          paso = {
            ...paso,
            slots: paso.slots.map((s) =>
              s.slotCodigo !== slot.slotCodigo
                ? s
                : {
                    ...s,
                    candidatos: s.candidatos.map((c) => ({
                      ...c,
                      defaultVarianteId:
                        c.defaultVarianteId && ids.has(c.defaultVarianteId)
                          ? c.defaultVarianteId
                          : null,
                      variantes: c.variantes.filter((v) =>
                        ids.has(v.varianteId),
                      ),
                    })),
                  },
            ),
          };
        }
        decisiones.set(slot.slotCodigo, {
          politica,
          estado: disponibles.length
            ? 'disponible'
            : 'requiere_reposicion',
          alternativas: evaluados,
        });
      }
    }
    const resultado = await this.ejecutarPasoBase(
      tenantId,
      paso,
      jobContext,
      errores,
      tarifasMap,
      periodo,
      outputsAcumulados,
      pasosPosteriores,
    );
    for (const material of resultado.materiales ?? []) {
      const decision = decisiones.get(material.slotCodigo);
      if (!decision) continue;
      material.seleccionStock = decision;
      // La consolidación recibe sólo alternativas permitidas; se vuelve a verificar el consumo del lote.
      if (
        decision.estado === 'requiere_reposicion' &&
        decision.politica !== 'SOLO_DISPONIBLES'
      )
        errores.push({
          codigo: 'material_auto_requiere_reposicion',
          severidad: 'WARNING',
          mensaje: `${material.materialDisplayName}: ninguna alternativa tiene stock suficiente. La cotización requiere reposición.`,
          rutaPasoId: paso.rutaPasoId,
          contexto: {
            configPasoId: paso.configPasoId,
            slotCodigo: material.slotCodigo,
            recomendadoVarianteId: material.materialVarianteId,
            alternativas: decision.alternativas,
          },
        });
    }
    if (stock && !errores.some((e) => e.severidad === 'ERROR'))
      stock.registrar([resultado]);
    return resultado;
  }

  private async ejecutarPasoBase(
    tenantId: string,
    pasoBase: PasoCargado,
    jobContext: JobContext,
    errores: ErrorMotor[],
    tarifasMap: Map<string, unknown>,
    periodo: string,
    outputsAcumulados: Set<string> = new Set(),
    pasosPosteriores: PasoCargado[] = [],
  ): Promise<PasoEjecutado> {
    const familia = resolverFamilia(pasoBase.familiaCodigo);

    // a.0) NIVEL DEL PASO — "Colocación a domicilio · Zona 2" es UN paso con
    //      niveles, no tres pasos. El nivel elegido por el comercial pisa el
    //      reloj, la dotación y los minutos de los bloques de tiempo extra
    //      ANTES de cualquier cálculo, para que el resto del motor vea un solo
    //      origen de verdad (mismo criterio que `aplicarCentroDefault`).
    //      Ver docs/cargos-por-paso-analisis-y-plan.md §8.
    const nivelPaso = resolverNivelPaso(
      pasoBase.paramsPasoJson,
      pasoBase.configPasoId,
      jobContext as unknown as Record<string, unknown>,
    );
    let paso = aplicarNivelAlPaso(
      pasoBase,
      jobContext as unknown as Record<string, unknown>,
    );

    // a) ACTIVACIÓN (D.1)
    const activacion = this.evaluarActivacion(paso, jobContext);
    if (!activacion.activado) {
      if (activacion.error) {
        errores.push({
          codigo: 'regla_activacion_invalida',
          severidad: 'ERROR',
          mensaje: `No se pudo evaluar la activación del paso ${paso.rutaPasoOrden}: ${activacion.error}`,
          rutaPasoId: paso.rutaPasoId,
          rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          sugerencia:
            'Corregir la regla condicional antes de volver a cotizar.',
        });
      }
      return {
        rutaPasoId: paso.rutaPasoId,
        rutaPasoOrden: paso.rutaPasoOrden,
        familiaCodigo: paso.familiaCodigo,
        configPasoId: paso.configPasoId,
        activado: false,
        razonNoActivado: activacion.razon,
        costoTotal: 0,
      };
    }

    const cantidadManualConfig = paso.modoTiempo === 'T-2' && !paso.tercerizado
      ? leerCantidadManual(paso.paramsPasoJson) : null;
    if (cantidadManualConfig) {
      const error = errorConfigCantidadManual(paso.paramsPasoJson)
        ?? errorValorCantidadManual(cantidadManualConfig, jobContext[cantidadManualKey(paso.configPasoId)]);
      if (error) {
        errores.push({ codigo: 'cantidad_manual_invalida', severidad: 'ERROR', mensaje: error,
          rutaPasoId: paso.rutaPasoId, rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          contexto: { configPasoId: paso.configPasoId, jobContextKey: cantidadManualKey(paso.configPasoId) } });
        return this.pasoAbortado(paso);
      }
    }

    const errorHerencia = this.validarHerenciaExplicita(paso, jobContext);
    if (errorHerencia) {
      errores.push(errorHerencia);
      return {
        rutaPasoId: paso.rutaPasoId,
        rutaPasoOrden: paso.rutaPasoOrden,
        familiaCodigo: paso.familiaCodigo,
        configPasoId: paso.configPasoId,
        activado: true,
        costoTotal: 0,
      };
    }

    // TERCERIZADO — el paso lo compra un proveedor: costo por su fuente, sin
    // máquina ni tiempo interno. docs/productos-tercerizados-diseno.md §5.
    if (paso.tercerizado) {
      return this.ejecutarPasoTercerizado(tenantId, paso, jobContext, errores);
    }

    // a.1) F.2.8 — Ejecutar validaciones D.7 declaradas por la familia
    if (familia) {
      const erroresValidacion = this.ejecutarValidaciones(
        familia,
        paso,
        jobContext,
        outputsAcumulados,
      );
      if (erroresValidacion.length > 0) {
        errores.push(...erroresValidacion);
        return {
          rutaPasoId: paso.rutaPasoId,
          rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          configPasoId: paso.configPasoId,
          activado: true,
          costoTotal: 0,
        };
      }
    }

    // b) G-F2 — Resolver máquina M-2 si el paso tiene candidatas. El comercial
    //    puede elegir vía `jobContext[\`maquinaSeleccionada_${configPasoId}\`]`.
    //    Si no eligió, gana esPreferida o la primera (orden ya es preferidas
    //    primero, después orden ascendente). Si no hay candidatas, mantiene M-1.
    const pasoConMaquina = this.resolverMaquinaM2(paso, jobContext);

    // c) RESOLVER PERFIL automáticamente si aplica (F.2.4 — D.2)
    const modoColorElegido = this.resolverModoColorComercial(
      pasoConMaquina,
      jobContext,
    );
    const sinImpresion = this.esModoSinImpresion(pasoConMaquina, jobContext);
    if (
      modoColorElegido &&
      !sinImpresion &&
      !this.findPerfilCompatiblePorModoColor(pasoConMaquina, modoColorElegido)
    ) {
      errores.push({
        codigo: 'perfil_modo_color_no_compatible',
        severidad: 'ERROR',
        mensaje: `El paso ${pasoConMaquina.rutaPasoOrden} no tiene perfil compatible con el modo de color seleccionado (${modoColorElegido}).`,
        rutaPasoId: pasoConMaquina.rutaPasoId,
        rutaPasoOrden: pasoConMaquina.rutaPasoOrden,
        familiaCodigo: pasoConMaquina.familiaCodigo,
        contexto: {
          configPasoId: pasoConMaquina.configPasoId,
          modoColor: modoColorElegido,
        },
        sugerencia:
          'Configurá un perfil operativo con ese modo de color o restringí las opciones comerciales del paso.',
      });
      return {
        rutaPasoId: pasoConMaquina.rutaPasoId,
        rutaPasoOrden: pasoConMaquina.rutaPasoOrden,
        familiaCodigo: pasoConMaquina.familiaCodigo,
        configPasoId: pasoConMaquina.configPasoId,
        activado: true,
        costoTotal: 0,
      };
    }
    if (!usaProcesamientoCorte(pasoConMaquina) && pasoConMaquina.perfil?.detalleJson &&
      typeof pasoConMaquina.perfil.detalleJson === 'object' && 'procesamientoCorteVersion' in pasoConMaquina.perfil.detalleJson) {
      errores.push({ codigo:'perfil_herramienta_requiere_operaciones',severidad:'ERROR',
        mensaje:'El perfil elegido es una receta por herramienta. Activá la cotización por operaciones vectoriales en este nodo.',rutaPasoId:pasoConMaquina.rutaPasoId });
      return this.pasoAbortado(pasoConMaquina);
    }
    const perfilDependeDelSustrato = usaProcesamientoCorte(pasoConMaquina) ||
      pasoConMaquina.familiaCodigo === 'corte_laser' ||
      pasoConMaquina.familiaCodigo === 'grabado_laser';
    let perfilResuelto =
      sinImpresion || perfilDependeDelSustrato
        ? null
        : this.resolverPerfil(pasoConMaquina, jobContext);
    paso = pasoConMaquina; // todo lo siguiente usa el paso con máquina resuelta

    // c.0) DOBLE FAZ — si el sustrato de este paso se duplica (aplicaMultiCaras),
    //   el paso procesa `cantidad × caras` piezas reales (cara + contracara). A
    //   partir de acá trabajamos con un JobContext del paso con las cantidades
    //   duplicadas y `caras=1`, para que el nesting (incl. la elección de rollo),
    //   el material y el tiempo salgan de las piezas reales SIN contar doble por
    //   los multiplicadores escalares de caras. El perfil (doble faz) ya se
    //   resolvió arriba con las caras originales. El precio comercial NO se ve
    //   afectado (usa la cantidad original, fuera de este método).
    const carasProcesadas = this.carasProcesadasPaso(paso, jobContext);
    if (carasProcesadas > 1) {
      jobContext = this.duplicarJobContextPorCaras(jobContext, carasProcesadas);
    }

    // c.1) RESOLVER MATERIAL PRELIMINAR (necesario para el nesting de pliegos
    //      o rollos: el algoritmo necesita conocer las dimensiones del sustrato).
    //      Si el slot principal no se puede resolver, el dispatcher devuelve null y
    //      se cae al fallback de m² crudos / cantidad directa.
    const slotPrincipal = paso.slots[0] ?? null;
    const materialPreliminar = slotPrincipal
      ? await this.resolverMaterialSlot(
          tenantId,
          slotPrincipal,
          jobContext,
          paso,
        )
      : null;

    // En láser, primero hay que conocer la variante realmente elegida por el
    // slot (también cuando MOTOR_ELIGE_AUTO) para seleccionar la velocidad del
    // perfil que cubre ese material y espesor.
    if (!sinImpresion && usaProcesamientoCorte(paso)) {
      try {
        const materialCorte = materialPreliminar ?? (jobContext.layout_produccion?.materialVarianteId
          ? await this.cargarVariantePorId(tenantId, jobContext.layout_produccion.materialVarianteId) : null);
        const preparacion = prepararProcesamientoCorte(paso, jobContext, materialCorte);
        paso = { ...paso, procesamientoCortePreparacion: preparacion };
        perfilResuelto = preparacion.perfiles.CORTE_COMPLETO as NonNullable<PasoCargado['perfil']>;
        // El perfil de corte se resuelve antes del nesting: determina el kerf.
        paso = { ...paso, perfil: perfilResuelto };
      } catch (error) {
        errores.push({ codigo: 'operaciones_corte_sin_configurar', severidad: 'ERROR',
          mensaje: error instanceof Error ? error.message : 'No se pudieron resolver las operaciones de corte.',
          rutaPasoId: paso.rutaPasoId, rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo });
        return this.pasoAbortado(paso);
      }
    } else if (!sinImpresion && perfilDependeDelSustrato) {
      const attrs = materialPreliminar?.atributosVarianteJson ?? {};
      const espesorMm = this.numeroPositivo(
        attrs.espesorMm ?? attrs.espesor_mm ?? attrs.espesor,
      );
      perfilResuelto = this.resolverPerfil(pasoConMaquina, jobContext, {
        materiaPrimaId: materialPreliminar?.materiaPrimaId ?? null,
        canonicalMaterialKey: materialPreliminar?.canonicalMaterialKey ?? null,
        espesorMm: espesorMm ?? null,
      });
    }
    if (!sinImpresion) {
      this.emitirAvisosDeFamilia(
        errores,
        pasoConMaquina,
        jobContext,
        perfilResuelto,
      );
    }

    // Derivador geométrico — SE CORRE UNA VEZ POR PASO, antes de resolver los
    // slots (la fuente LED se selecciona por los watts derivados) y del
    // nesting. El resultado queda cacheado en el JobContext: de ahí leen la
    // cantidad del paso, los outputs canónicos, los slots derivados y el
    // guard del bucle principal. Si la familia declara `materialSlot`, sus
    // atributos de variante alimentan la derivación (cobertura del módulo
    // LED) — el slot se busca POR CÓDIGO: el orden de paso.slots no está
    // garantizado y slots[0] puede ser otro.
    if (familia?.derivador) {
      let materialDerivador: {
        atributosVarianteJson?: Record<string, unknown> | null;
      } | null = null;
      if (familia.derivador.materialSlot) {
        const slotDeclarado =
          paso.slots.find(
            (sl) => sl.slotCodigo === familia.derivador?.materialSlot,
          ) ?? null;
        materialDerivador = slotDeclarado
          ? slotDeclarado === slotPrincipal
            ? materialPreliminar
            : await this.resolverMaterialSlot(
                tenantId,
                slotDeclarado,
                jobContext,
                paso,
              )
          : null;
      }
      const derivacionPaso = runDerivador(
        familia.derivador.codigo,
        jobContext,
        this.paramsEfectivosDelPaso(paso, jobContext),
        materialDerivador?.atributosVarianteJson ?? null,
      );
      derivacionesDelJobContext(jobContext)[paso.configPasoId] = derivacionPaso;
      this.promoverCanonDerivador(
        jobContext,
        familia.derivador,
        derivacionPaso,
      );
    }

    // El perfil efectivo también determina las restricciones geométricas
    // (p. ej., ancho de corte); debe coincidir con el de la planificación previa.
    if (perfilResuelto && !sinImpresion) paso = { ...paso, perfil: perfilResuelto };

    // d) NESTING (G-M1 — F.2.13): si el paso usa CALCULADO_POR_PASO y la familia
    //    está soportada por el dispatcher, ejecutamos el algoritmo correspondiente
    //    y obtenemos cantidadCalculada con desperdicio real. Para impresión por
    //    hoja mantenemos compatibilidad con rutas viejas: si está configurada
    //    como HEREDAR pero no existe output previo de pre-prensa, calcula su
    //    propio nesting en el paso productivo.
    let nestingDispatch: NestingDispatchResult | null = null;
    const debeCalcularNestingProductivo =
      paso.mecanismoCantidad === 'CALCULADO_POR_PASO' ||
      debeEjecutarNestingVectorial(paso, jobContext) ||
      debeEjecutarNestingRectangularCorte(paso, jobContext) ||
      this.debeAutocalcularNestingSiNoHayOutput(paso, jobContext) ||
      this.debeCalcularNestingLaminado(paso);
    if (debeCalcularNestingProductivo) {
      try {
        nestingDispatch = await runNestingForPaso(
          paso,
          this.getJobContextParaNesting(paso, jobContext),
          materialPreliminar,
          {
            ...this.opcionesNesting(tenantId),
            pasosCortePosteriores: await this.resolverCortesDelLayout(
              paso, pasosPosteriores, jobContext, materialPreliminar, tenantId,
            ),
          },
        );
      } catch (error) {
        if (error instanceof MotorCotizacionError) {
          errores.push({
            ...error.toErrorMotor(),
            rutaPasoId: paso.rutaPasoId,
            rutaPasoOrden: paso.rutaPasoOrden,
            familiaCodigo: paso.familiaCodigo,
          });
          return this.pasoAbortado(paso);
        }
        if (error instanceof NestingIrregularError) {
          errores.push({
            codigo: 'nesting_irregular_incompatible_con_maquina',
            severidad: 'ERROR',
            mensaje: error.message,
            rutaPasoId: paso.rutaPasoId,
            rutaPasoOrden: paso.rutaPasoOrden,
            familiaCodigo: paso.familiaCodigo,
            sugerencia:
              'Elegí un formato compatible o fraccioná la placa antes de cotizar; revisá también la orientación y el eje abierto de la máquina.',
          });
          return this.pasoAbortado(paso);
        }
        throw error;
      }
      nestingDispatch = this.aplicarPasadasLaminadoPorCaras(
        paso,
        jobContext,
        nestingDispatch,
      );
    }
    // FRONTERA-NESTING: cada familia del sistema que DEBE acomodar declara
    // cuándo cortar y con qué diagnóstico. El diagnóstico queda PROPIO de cada
    // familia —ahí está su valor: laminado compara film vs máquina, área
    // encuentra la pieza que no entra, montaje distingue la fuente de piezas—
    // pero el andamiaje (condición + corte con la cantidad en 0) es uno solo.
    // Cortan sólo si la familia debía nestear y el dispatcher no dio layout.
    // Cada guard se activa por el `guardSinLayout` que la familia DECLARA en
    // su nestingConfig, no por familiaCodigo. [Etapa F2]
    if (debeCalcularNestingProductivo && !nestingDispatch) {
      const guardsNesting: Array<{
        guard: GuardSinLayoutNesting;
        debeCortar: () => boolean;
        error: () => ErrorMotor;
      }> = [
        {
          guard: 'laminado_rollo',
          debeCortar: () =>
            !!materialPreliminar && this.debeCalcularNestingLaminado(paso),
          error: () =>
            this.errorNestingLaminadoInvalido(
              paso,
              jobContext,
              materialPreliminar!,
            ),
        },
        {
          guard: 'pouch',
          debeCortar: () =>
            !!materialPreliminar &&
            paso.mecanismoCantidad === 'CALCULADO_POR_PASO',
          error: () =>
            this.errorNestingPouchInvalido(
              paso,
              jobContext,
              materialPreliminar!,
            ),
        },
        {
          // Corta en dos escenarios: pliego AUTOMÁTICO sin candidato válido,
          // o pliego FIJO resoluble (medidas de pliego y de pieza presentes)
          // donde no salió layout → la pieza no entra en el pliego. Antes el
          // caso fijo caía al fallback silencioso y el síntoma aparecía
          // pasos después (guillotina sin pliegos_calculados).
          guard: 'pliego_digital',
          debeCortar: () =>
            this.tienePliegoImpresionAutomatico(paso) ||
            getImposicionCaballeteConfig(paso) != null ||
            this.hojaTienePliegoResoluble(paso, jobContext, materialPreliminar),
          error: () =>
            this.tienePliegoImpresionAutomatico(paso)
              ? this.errorPliegoImpresionAutomaticoInvalido(paso)
              : getImposicionCaballeteConfig(paso) != null
                ? this.errorImposicionCaballete(
                    paso,
                    jobContext,
                    materialPreliminar,
                  )
                : this.errorPiezaNoEntraEnPliegoImpresion(
                    paso,
                    jobContext,
                    materialPreliminar,
                  ),
        },
        {
          // Sólo corta si el sustrato es resoluble (rollo o pliego con
          // medidas): entonces una pieza NO ENTRA. Sin sustrato resoluble se
          // mantiene el fallback silencioso (material sin resolver).
          guard: 'sustrato',
          debeCortar: () =>
            this.areaTieneSustratoResoluble(
              paso,
              jobContext,
              materialPreliminar,
            ),
          error: () =>
            this.errorPiezaNoEntraEnSustrato(
              paso,
              jobContext,
              resolveNestingConfig(
                paso,
                this.getJobContextParaNesting(paso, jobContext),
                materialPreliminar,
              ),
            ),
        },
        {
          // Sin layout, cotizar con la cantidad cruda dejaría el montaje sin
          // plan. Causa típica: fuentePiezasMontaje='pliegos_impresos' cuando
          // la impresión previa va en rollo y no publica pliegos.
          guard: 'montaje',
          debeCortar: () => true,
          error: () =>
            this.errorMontajeSinNesting(paso, jobContext, materialPreliminar),
        },
      ];

      const guardDeclarado = guardSinLayoutDeFamilia(paso.familiaCodigo);
      const guard = guardsNesting.find(
        (g) => g.guard === guardDeclarado && g.debeCortar(),
      );
      if (guard) {
        errores.push(guard.error());
        return this.pasoAbortado(paso);
      }

      // [E1 pasos-tenant] Acá vivía un guard aparte para familias de tenant
      // "que eligieron superficie pero no tienen guard propio". Ya no existe
      // ese caso: una instancia HEREDA el `guardSinLayout` de su plantilla,
      // así que corta por la tabla de guards de arriba como cualquier paso.
    }

    // El pliego que carga la impresora puede ser menor que la hoja comprada,
    // pero nunca mayor. La conversión de compra es una restricción física, no
    // un simple factor de costo: si da cero, continuar cobraría una hoja que no
    // puede producir el pliego configurado.
    const sheetDispatch = nestingDispatch?.substrates.find(
      (sub) => sub.kind === 'sheet',
    );
    const usaConversionCompra = Boolean(
      primitivasDeFamilia(paso.familiaCodigo)?.compraSustrato,
    );
    const usaMaterialPropioDelCandidato = Boolean(
      nestingDispatch?.pliegoImpresionSeleccionado?.materiaPrima,
    );
    if (
      sheetDispatch?.kind === 'sheet' &&
      usaConversionCompra &&
      !usaMaterialPropioDelCandidato &&
      materialPreliminar
    ) {
      const attrs = materialPreliminar.atributosVarianteJson ?? {};
      const compraAnchoMm = Number(attrs.anchoMm ?? attrs.widthMm ?? 0);
      const compraAltoMm = Number(
        attrs.largoMm ?? attrs.altoMm ?? attrs.heightMm ?? 0,
      );
      if (compraAnchoMm > 0 && compraAltoMm > 0) {
        const conversion = calculateSustratoToPliegoConversion({
          sustrato: { anchoMm: compraAnchoMm, altoMm: compraAltoMm },
          pliegoImpresion: {
            anchoMm: sheetDispatch.widthMm,
            altoMm: sheetDispatch.heightMm,
          },
        });
        if (conversion.pliegosPorSustrato === 0) {
          errores.push({
            codigo: 'pliego_impresion_no_entra_en_sustrato_compra',
            severidad: 'ERROR',
            rutaPasoId: paso.rutaPasoId,
            rutaPasoOrden: paso.rutaPasoOrden,
            familiaCodigo: paso.familiaCodigo,
            mensaje: `El pliego de impresión de ${Math.round(sheetDispatch.widthMm)} × ${Math.round(sheetDispatch.heightMm)} mm no entra en la hoja comprada de ${Math.round(compraAnchoMm)} × ${Math.round(compraAltoMm)} mm.`,
            sugerencia:
              'Elegí una hoja de compra más grande o configurá un pliego de impresión más chico.',
          });
          return this.pasoAbortado(paso);
        }
      }
    }

    // F3 cartelería — un rollo más ancho que la boca de la máquina no se
    // puede cargar físicamente, aunque el acomodo geométrico cierre. Sin este
    // guard el motor cotizaba una lona de 3,20 m en una impresora de 1,80 y
    // el viewer dibujaba el imposible.
    const rolloDispatch = nestingDispatch?.substrates?.find(
      (sub) => sub.kind === 'roll',
    );
    const bocaMm = Number(paso.maquina?.anchoUtil ?? 0);
    if (rolloDispatch && bocaMm > 0 && rolloDispatch.widthMm > bocaMm) {
      errores.push({
        codigo: 'rollo_mas_ancho_que_boca',
        severidad: 'ERROR',
        rutaPasoId: paso.rutaPasoId,
        rutaPasoOrden: paso.rutaPasoOrden,
        familiaCodigo: paso.familiaCodigo,
        mensaje: `El rollo elegido mide ${Math.round(rolloDispatch.widthMm)} mm de ancho y la boca de "${paso.maquina?.nombre ?? 'la máquina'}" es de ${Math.round(bocaMm)} mm: no se puede cargar.`,
        sugerencia:
          'Elegí un rollo que entre en la máquina, o una máquina con boca más ancha.',
      });
      return this.pasoAbortado(paso);
    }

    // d.1) El look-ahead de pre_prensa se retiró: pre-prensa espiaba el paso
    //      de impresión siguiente para correr SU nesting y publicar la
    //      imposición. Mientras fue así, ningún producto podía imprimirse sin
    //      un paso de pre-prensa. Ahora acomoda el paso que imprime, que es
    //      el que conoce la máquina, el pliego y el material.

    // e) TIEMPO (D.4) — usa el perfil resuelto si difiere del default; si hay
    //    nesting, su cantidadCalculada se usa como cantidad efectiva del paso.
    const pasoConPerfil: PasoCargado = perfilResuelto
      ? { ...paso, perfil: perfilResuelto }
      : paso;
    if (
      pasoConPerfil.perfil &&
      !this.esTipoPerfilCompatibleConFamilia(
        pasoConPerfil.familiaCodigo,
        pasoConPerfil.perfil.tipoPerfil,
      )
    ) {
      errores.push({
        codigo: 'perfil_maquina_incompatible_con_familia',
        severidad: 'ERROR',
        mensaje: `El perfil ${pasoConPerfil.perfil.nombre} no es compatible con la familia ${pasoConPerfil.familiaCodigo}.`,
        rutaPasoId: pasoConPerfil.rutaPasoId,
        rutaPasoOrden: pasoConPerfil.rutaPasoOrden,
        familiaCodigo: pasoConPerfil.familiaCodigo,
        contexto: {
          perfilId: pasoConPerfil.perfil.id,
          tipoPerfil: pasoConPerfil.perfil.tipoPerfil ?? null,
        },
        sugerencia:
          'Seleccionar un perfil operativo compatible con el tipo de operación del paso.',
      });
      return this.pasoAbortado(pasoConPerfil);
    }
    let recorridoCorte: PasoEjecutado['recorridoCorte'];
    if (
      pasoConPerfil.familiaCodigo === 'corte_hilo_caliente' &&
      nestingDispatch &&
      !(Number(jobContext.placasVectorialesManuales) > 0)
    ) {
      try {
        recorridoCorte = await this.generarRecorridoCorteCotizacion(
          pasoConPerfil,
          nestingDispatch,
        );
        jobContext.piezaPerimetroTotalM =
          recorridoCorte.reduce(
            (sum, placa) => sum + placa.longitudTotalMm,
            0,
          ) / 1_000;
      } catch (error) {
        errores.push({
          codigo: 'recorrido_corte_no_generable',
          severidad: 'ERROR',
          mensaje:
            error instanceof Error
              ? error.message
              : 'No se pudo generar el recorrido de corte.',
          rutaPasoId: pasoConPerfil.rutaPasoId,
          rutaPasoOrden: pasoConPerfil.rutaPasoOrden,
          familiaCodigo: pasoConPerfil.familiaCodigo,
          sugerencia:
            'Revisar la geometría del SVG y el perfil de la máquina de corte.',
        });
        return this.pasoAbortado(pasoConPerfil);
      }
    }
    if (pasoConPerfil.procesamientoCortePreparacion) {
      try {
        pasoConPerfil.procesamientoCorteCosteado = calcularProcesamientoCorte(
          pasoConPerfil, jobContext, pasoConPerfil.procesamientoCortePreparacion, nestingDispatch);
      } catch (error) {
        errores.push({ codigo: 'operaciones_corte_no_cotizables', severidad: 'ERROR',
          mensaje: error instanceof Error ? error.message : 'No se pudo calcular el trabajo de corte.',
          rutaPasoId: paso.rutaPasoId, rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo });
        return this.pasoAbortado(paso);
      }
    }
    const tiempo = sinImpresion
      ? this.tiempoCero()
      : this.calcularTiempo(
          pasoConPerfil,
          jobContext,
          errores,
          tarifasMap,
          periodo,
          nestingDispatch,
          materialPreliminar,
        );

    // f) MATERIALES (D.5) — F.2.5: HARDCODED + COMERCIAL_ELIGE + MOTOR_ELIGE_AUTO.
    //    Si hay nesting con cantidad calculada, usamos esa cantidad para fórmulas
    //    compatibles (por_metro_lineal con shelf-rollo, por_unidad_productiva con
    //    grid-2d-single → pliegos).
    const materiales = await this.calcularMateriales(
      tenantId,
      pasoConPerfil,
      jobContext,
      nestingDispatch,
      errores,
      materialPreliminar,
    );
    if (tiempo.procesamientoCorte) materiales.push(...lineasDesgasteCorte(tiempo.procesamientoCorte));
    const materialesCosto = materiales.reduce(
      (acc, m) => acc + m.costoTotal,
      0,
    );

    // f.2) TIEMPO EXTRA DEL PASO (preparación, traslado): los minutos ya están
    //      en `tiempo.totalMin` (los cuenta la ETA); acá sólo se totaliza su
    //      costo, que va separado del tiempo de trabajo.
    const tiemposExtra = sinImpresion ? [] : (tiempo.tiemposExtra ?? []);
    const tiempoExtraCosto = tiemposExtra.reduce(
      (acc, bloque) => acc + bloque.costo,
      0,
    );

    // g) CARGOS DIRECTOS A NIVEL PASO (G-M3 / D.6)
    //    Base de PORCENTAJE_SOBRE_BASE = subtotal del PASO (tiempo de trabajo +
    //    tiempo extra + materiales): un recargo sobre el paso se cobra sobre
    //    todo lo que el paso cuesta.
    const subtotalPaso = tiempo.costo + tiempoExtraCosto + materialesCosto;
    const cargosDirectosPaso = sinImpresion
      ? []
      : this.aplicarCargosPaso(
          paso.cargosDirectosPaso,
          jobContext,
          subtotalPaso,
          nivelPaso?.codigo ?? null,
          errores,
        );
    const cargosPasoTotal = cargosDirectosPaso.reduce(
      (acc, c) => acc + c.monto,
      0,
    );

    // h) G-M2 — Outputs canónicos: la familia declara qué publica al jobContext.
    //    Cantidad efectiva del paso depende del mecanismo:
    //      - DIRECT_FROM_JOBCONTEXT: jobContext.cantidad
    //      - HEREDAR_DEL_OUTPUT_CANONICO: ya resuelto en calcularTiempo
    //      - CALCULADO_POR_PASO: nestingDispatch.cantidadCalculada
    //      - CONVERSION: piezas/unidades de empaque (ya calculado por resolverCantidad)
    const cantidadEfectiva = nestingDispatch
      ? nestingDispatch.cantidadCalculada
      : this.resolverCantidad(paso, jobContext, null, materialPreliminar);

    const outputsCanonicos = calcularOutputsCanonicos(familia, {
      paso,
      jobContext,
      tiempo,
      materiales,
      nestingDispatch,
      cantidadEfectiva,
    });

    // B.3.2 — Vista estandarizada de los outputs (Registro de Capacidades),
    // para trazabilidad y UI. Aditiva: las keys planas siguen intactas.
    const capacidades = capacidadesEmitidas({
      outputsCanonicos,
      cantidadEfectiva,
      totalMin: tiempo?.totalMin,
    });

    const nestingResult: NestingEjecutado | undefined = nestingDispatch
      ? {
          algorithm: nestingDispatch.algorithm,
          algorithmPolicy: resolveNestingConfig(
            pasoConPerfil,
            this.getJobContextParaNesting(pasoConPerfil, jobContext),
            materialPreliminar,
          ).algorithm,
          cantidadCalculada: nestingDispatch.cantidadCalculada,
          unidad: nestingDispatch.unidad,
          aprovechamientoPct: nestingDispatch.aprovechamientoPct,
          maquina: paso.maquina
            ? { id: paso.maquina.id, nombre: paso.maquina.nombre }
            : undefined,
          sustrato: materialPreliminar
            ? {
                materialVarianteId: materialPreliminar.id,
                nombre:
                  materialPreliminar.materiaPrimaNombre ??
                  materialPreliminar.nombreVariante ??
                  materialPreliminar.sku,
              }
            : undefined,
          substrates: nestingDispatch.substrates,
          placements: nestingDispatch.placements,
          piezasPorPliego: nestingDispatch.piezasPorPliego,
          consumedLengthMm: nestingDispatch.consumedLengthMm,
          machineRunLengthMm: nestingDispatch.machineRunLengthMm,
          piezasAcomodadas: nestingDispatch.piezasAcomodadas,
          demandaRectangular: nestingDispatch.demandaRectangular,
          demandaNesting: nestingDispatch.demandaNesting,
          solucionNesting: nestingDispatch.solucionNesting,
          commonLine: nestingDispatch.commonLine,
          layoutVinculadoGeometriaVectorial:
            nestingDispatch.layoutVinculadoGeometriaVectorial,
          costingSegmentSteps:
            this.resolverSegmentosCosteoNesting(pasoConPerfil),
          perfil: pasoConPerfil.perfil
            ? {
                id: pasoConPerfil.perfil.id,
                nombre: pasoConPerfil.perfil.nombre,
              }
            : undefined,
          modoColor: modoColorElegido,
          tecnologia: this.resolverTecnologiaMaquina(pasoConPerfil.maquina),
          carasProcesadas,
          tintasAdicionales: Array.isArray(jobContext.tintasAdicionales)
            ? jobContext.tintasAdicionales
                .filter((tinta): tinta is string => typeof tinta === 'string')
                .sort()
            : undefined,
          estrategiaDisposicion: nestingDispatch.estrategiaDisposicion,
          visualConfig: nestingDispatch.visualConfig,
          outputsCanonicos,
          costingPreview: this.buildNestingCostingPreview(
            nestingDispatch,
            materiales,
          ),
          pliegoImpresionSeleccionado:
            nestingDispatch.pliegoImpresionSeleccionado,
          talonarioGrouping: nestingDispatch.talonarioGrouping,
        }
      : undefined;

    // Estructura del bastidor para el visor 3D de Producción: la deja el
    // derivador en su traza (con los params efectivos del paso). Se persiste
    // en la trazabilidad, igual que `nestingResult`, para dibujar lo cotizado.
    const estructuraBastidor = derivacionesDelJobContext(jobContext)[
      paso.configPasoId
    ]?.traza?.estructura as EstructuraBastidorEjecutada | undefined;

    return {
      rutaPasoId: paso.rutaPasoId,
      rutaPasoOrden: paso.rutaPasoOrden,
      familiaCodigo: paso.familiaCodigo,
      nombreVisible: this.resolverNombreVisiblePaso(paso, jobContext),
      ...(sinImpresion && { materialSinImpresion: true }),
      configPasoId: paso.configPasoId,
      activado: true,
      cantidadManual: cantidadManualConfig ? {
        etiqueta: cantidadManualConfig.etiqueta.trim(), unidad: cantidadManualConfig.unidad.trim(),
        valor: jobContext[cantidadManualKey(paso.configPasoId)] as number,
      } : undefined,
      tiempo,
      materiales,
      cargosDirectosPaso,
      nivelAplicado: nivelPaso
        ? { codigo: nivelPaso.codigo, nombre: nivelPaso.nombre }
        : null,
      costoTotal: subtotalPaso + cargosPasoTotal,
      outputsCanonicos,
      capacidades,
      nestingResult,
      recorridoCorte,
      estructuraBastidor,
      iluminacionTira: derivacionesDelJobContext(jobContext)[paso.configPasoId]?.traza?.iluminacionTira as PasoEjecutado['iluminacionTira'],
      iluminacionTubos: derivacionesDelJobContext(jobContext)[paso.configPasoId]?.traza?.iluminacionTubos as PasoEjecutado['iluminacionTubos'],
    };
  }

  /**
   * G-M3 — Aplica los cargos directos a nivel PASO.
   *
   * Misma semántica que `aplicarCargosCotizacion`, pero el `subtotalBase` para
   * PORCENTAJE_SOBRE_BASE es el costo del paso (tiempo + materiales), no de la
   * cotización completa.
   *
   * Reutiliza los helpers `evaluarActivacionCargo` y `calcularMontoCargo`,
   * que son genéricos por construcción.
   */
  private aplicarCargosPaso(
    cargos: CargoPasoCargado[],
    jobContext: JobContext,
    subtotalPaso: number,
    nivelCodigo: string | null,
    errores: ErrorMotor[],
  ): CargoDirectoEjecutado[] {
    const ejecutados: CargoDirectoEjecutado[] = [];
    for (const cargo of cargos) {
      if (cargo.nivelCodigo && cargo.nivelCodigo !== nivelCodigo) continue;
      const activacion = this.evaluarActivacionCargo(cargo, jobContext);
      if (activacion.error) {
        errores.push({
          codigo: 'regla_cargo_invalida',
          severidad: 'ERROR',
          mensaje: `No se pudo evaluar el cargo "${cargo.catalogo.nombre}": ${activacion.error}`,
          sugerencia: 'Corregir la activación o configuración del cargo.',
          contexto: { cargoId: cargo.id, cargoCodigo: cargo.catalogo.codigo },
        });
        continue;
      }
      if (!activacion.activado) continue;

      const config = this.combinarConfigCargo(
        cargo.catalogo.configJson,
        cargo.configOverrideJson,
      );
      let monto: number;
      try {
        monto = this.calcularMontoCargo(
          cargo.catalogo.modoCalculo,
          config,
          jobContext,
          subtotalPaso,
        );
      } catch (error) {
        errores.push({
          codigo: 'config_cargo_invalida',
          severidad: 'ERROR',
          mensaje: `El cargo "${cargo.catalogo.nombre}" no se puede calcular: ${error instanceof Error ? error.message : String(error)}`,
          sugerencia: 'Completar la configuración monetaria del cargo.',
          contexto: { cargoId: cargo.id, cargoCodigo: cargo.catalogo.codigo },
        });
        continue;
      }

      ejecutados.push({
        cargoDirectoCatalogoId: cargo.cargoDirectoCatalogoId,
        cargoCodigo: cargo.catalogo.codigo,
        cargoNombre: cargo.catalogo.nombre,
        modoCalculo: cargo.catalogo.modoCalculo as
          | 'MONTO_FIJO_PLANO'
          | 'PORCENTAJE_SOBRE_BASE'
          | 'POR_UNIDAD_INPUT',
        monto,
        aplicaMargen: cargo.aplicaMargenOverride ?? cargo.catalogo.aplicaMargen,
        detalle: {
          config,
          baseCalculo: subtotalPaso,
          scope: cargo.nivelCodigo ? 'NIVEL' : 'PASO',
          nivelCodigo: cargo.nivelCodigo,
        },
      });
    }
    return ejecutados;
  }

  private esPasoImpresion(paso: Pick<PasoCargado, 'familiaCodigo'>) {
    // [Etapa F3] La familia declara ser de impresión; antes era un Set.
    return resolverFamilia(paso.familiaCodigo)?.esImpresion === true;
  }

  private esModoSinImpresion(paso: PasoCargado, jobContext: JobContext) {
    return (
      this.esPasoImpresion(paso) &&
      this.resolverModoColorComercial(paso, jobContext) === MODO_SIN_IMPRESION
    );
  }

  private tiempoCero(): NonNullable<PasoEjecutado['tiempo']> {
    return {
      setupMin: 0,
      runMin: 0,
      cleanupMin: 0,
      tiempoFijoMin: 0,
      totalMin: 0,
      costo: 0,
    };
  }

  private getJobContextParaNesting(paso: PasoCargado, jobContext: JobContext) {
    if (!this.esModoSinImpresion(paso, jobContext)) return jobContext;

    const currentRuntime =
      jobContext.configPasoRuntime &&
      typeof jobContext.configPasoRuntime === 'object' &&
      !Array.isArray(jobContext.configPasoRuntime)
        ? jobContext.configPasoRuntime
        : {};
    const currentPasoRuntime =
      currentRuntime[paso.configPasoId] &&
      typeof currentRuntime[paso.configPasoId] === 'object' &&
      !Array.isArray(currentRuntime[paso.configPasoId])
        ? currentRuntime[paso.configPasoId]
        : {};
    const currentNesting =
      currentPasoRuntime.nestingConfig &&
      typeof currentPasoRuntime.nestingConfig === 'object' &&
      !Array.isArray(currentPasoRuntime.nestingConfig)
        ? currentPasoRuntime.nestingConfig
        : {};

    return {
      ...jobContext,
      configPasoRuntime: {
        ...currentRuntime,
        [paso.configPasoId]: {
          ...currentPasoRuntime,
          nestingConfig: {
            ...currentNesting,
            pieceBleedMm: 0,
            separationHMm: 0,
            separationVMm: 0,
            margins: {
              leftMm: 0,
              rightMm: 0,
              topMm: 0,
              bottomMm: 0,
              startMm: 0,
              endMm: 0,
            },
            extraMargins: {
              leftMm: 0,
              rightMm: 0,
              topMm: 0,
              bottomMm: 0,
              startMm: 0,
              endMm: 0,
            },
          },
        },
      },
    } satisfies JobContext;
  }

  private resolverNombreVisiblePaso(paso: PasoCargado, jobContext: JobContext) {
    if (this.esModoSinImpresion(paso, jobContext))
      return 'Material sin impresión';

    // [Etapa C] El nombre real de la familia va antes que humanizar el
    // código: para una familia tenant el código es un UUID y "humanizarlo"
    // es mostrarle el UUID al comercial (bug encontrado en el E2E).
    const nombreDeclarado =
      paso.nombreVisible?.trim() ||
      resolverFamilia(paso.familiaCodigo)?.nombre ||
      this.humanizarCodigo(paso.familiaCodigo);
    // El nivel va en el nombre: para el operario no es lo mismo ir a Zona 2
    // que quedarse en el taller, y el tablero sólo muestra el nombre.
    const nivel = resolverNivelPaso(
      paso.paramsPasoJson,
      paso.configPasoId,
      jobContext as unknown as Record<string, unknown>,
    );
    const base = nivel
      ? `${nombreDeclarado} · ${nivel.nombre}`
      : nombreDeclarado;
    if (!this.esPasoImpresion(paso)) return base;

    const modoColor = this.resolverModoColorComercial(paso, jobContext);
    if (!modoColor || modoColor === MODO_SIN_IMPRESION) return base;
    const label = MODO_COLOR_LABELS[modoColor] ?? modoColor;
    return base
      .toLocaleLowerCase('es-AR')
      .includes(label.toLocaleLowerCase('es-AR'))
      ? base
      : `${base} ${label}`;
  }

  private humanizarCodigo(value: string) {
    return value
      .replaceAll('_', ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^\w/, (char) => char.toUpperCase());
  }

  private debeAutocalcularNestingSiNoHayOutput(
    paso: PasoCargado,
    jobContext: JobContext,
  ): boolean {
    if (paso.mecanismoCantidad !== 'HEREDAR_DEL_OUTPUT_CANONICO') {
      return false;
    }
    // El autocálculo al heredar sin output es de la impresión digital sobre
    // pliego (estrategia declarada). [Etapa F2]
    if (estrategiaNestingDeFamilia(paso.familiaCodigo) !== 'pliego_digital') {
      return false;
    }

    const config = (paso.mecanismoCantidadConfigJson ?? {}) as Record<
      string,
      unknown
    >;
    const campoExplicito =
      typeof config.campoOutput === 'string' ? config.campoOutput : null;
    const campo =
      campoExplicito ?? defaultOutputParaHeredar(paso.familiaCodigo);
    if (!campo) return true;

    const valor = (jobContext as Record<string, unknown>)[campo];
    return !(typeof valor === 'number' && Number.isFinite(valor) && valor > 0);
  }

  /** D.1 — Decidir si el paso se activa. */
  private evaluarActivacion(
    paso: PasoCargado,
    jobContext: JobContext,
  ): { activado: boolean; razon?: string; error?: string } {
    const estadoResuelto = (jobContext as ContextoEstados)[ESTADOS_ACTIVACION]?.get(paso.configPasoId);
    if (estadoResuelto) return estadoResuelto;

    const modo = paso.modoActivacion ?? 'OBLIGATORIO';

    if (modo === 'NO_EJECUTAR') {
      return {
        activado: false,
        razon: 'Paso configurado como NO EJECUTAR para esta ruta del producto',
      };
    }

    if (modo === 'OBLIGATORIO') {
      return { activado: true };
    }

    if (modo === 'OPCIONAL') {
      const opcionales = jobContext.opcionalesActivados ?? {};
      const activadoPorComercial = opcionales[paso.configPasoId] === true;
      return {
        activado: activadoPorComercial,
        razon: activadoPorComercial
          ? undefined
          : 'Paso OPCIONAL no activado por el comercial',
      };
    }

    if (modo === 'CONDICIONAL') {
      // F.2.2: evaluar JsonLogic contra el JobContext
      const evaluacion = evaluarRegla(
        paso.condicionActivacionJson,
        jobContext as unknown as Record<string, unknown>,
      );
      if (evaluacion.error) {
        return {
          activado: false,
          razon: `Error evaluando regla CONDICIONAL: ${evaluacion.error}`,
          error: evaluacion.error,
        };
      }
      return {
        activado: evaluacion.resultado,
        razon: evaluacion.resultado
          ? undefined
          : 'Regla CONDICIONAL no se cumple en el contexto actual',
      };
    }

    return {
      activado: false,
      razon: `Modo de activación desconocido: ${modo}`,
      error: `Modo de activación desconocido: ${modo}`,
    };
  }

  /** Una herencia modelada explícitamente nunca cae al output plano legacy. */
  private validarHerenciaExplicita(
    paso: PasoCargado,
    jobContext: JobContext,
  ): ErrorMotor | null {
    if (paso.mecanismoCantidad !== 'HEREDAR_DEL_OUTPUT_CANONICO') return null;
    const config = (paso.mecanismoCantidadConfigJson ?? {}) as Record<
      string,
      unknown
    >;
    if (!Object.prototype.hasOwnProperty.call(config, 'origen')) return null;
    const origen = config.origen as {
      rutaPasoId?: unknown;
      capacidad?: unknown;
    } | null;
    const rutaPasoId =
      origen && typeof origen.rutaPasoId === 'string'
        ? origen.rutaPasoId.trim()
        : '';
    const capacidad =
      origen && typeof origen.capacidad === 'string'
        ? origen.capacidad.trim()
        : 'unidades_procesadas';
    const valor = resolverHerenciaExplicita(
      config,
      jobContext as Record<string, unknown>,
    );
    if (rutaPasoId && valor !== null) return null;

    return {
      codigo: 'herencia_explicita_no_resoluble',
      severidad: 'ERROR',
      mensaje: rutaPasoId
        ? `El paso ${paso.rutaPasoOrden} debe heredar "${capacidad}" del paso configurado, pero ese origen no la publicó.`
        : `El paso ${paso.rutaPasoOrden} tiene una herencia explícita incompleta.`,
      rutaPasoId: paso.rutaPasoId,
      rutaPasoOrden: paso.rutaPasoOrden,
      familiaCodigo: paso.familiaCodigo,
      contexto: { origenRutaPasoId: rutaPasoId || null, capacidad },
      sugerencia:
        'Elegir un paso anterior activo que publique esa capacidad, o quitar el origen explícito.',
    };
  }

  /** D.4 — Calcular tiempo del paso (versión MVP + F.2.10 tarifas reales). */
  private calcularTiempo(
    paso: PasoCargado,
    jobContext: JobContext,
    errores: ErrorMotor[],
    tarifasMap: Map<string, unknown>,
    periodo: string,
    nestingDispatch: NestingDispatchResult | null = null,
    materialPreliminar: {
      atributosVarianteJson?: Record<string, unknown> | null;
    } | null = null,
  ): NonNullable<PasoEjecutado['tiempo']> {
    const modoTiempo = modoTiempoEfectivo(paso.familiaCodigo, paso.modoTiempo);

    // Tiempo manual del comercial (docs/tiempo-manual-por-paso-diseno.md):
    // gana sobre cualquier modoTiempo. Es una estimación ABSOLUTA del trabajo
    // (los multiplicadores no aplican) y reemplaza al tiempoFijo del paso para
    // no contar doble; setup/cleanup se suman igual porque preparar la máquina
    // no depende del trabajo puntual.
    const cantidadIngresada = modoTiempo === 'T-2' && usaCantidadManual(paso.paramsPasoJson);
    const tiempoManualMin = cantidadIngresada ? null : this.resolverTiempoManualMin(
      paso,
      jobContext,
      errores,
    );

    // Omitir setup/cleanup: la cotización declara que NO debe contar la preparación
    // de máquina (ni en costo ni en precio). Lo usa el TPV Centro de copiado, que
    // por decisión de negocio no cobra el setup (busca volumen y precio por hoja
    // claro). Su producto plantilla tiene un solo paso, así que el flag global
    // aplica al paso de impresión.
    const jc = jobContext as Record<string, unknown> | undefined;
    const omitirSetupCleanup = jc?.omitirSetupCleanup === true;

    // Setup, cleanup, tiempoFijo: jerarquía override > perfil > familia > 0
    const procesamientoCorte = paso.procesamientoCorteCosteado;
    const setupMin = omitirSetupCleanup
      ? 0
      : (paso.setupOverrideMin ?? procesamientoCorte?.configuracion.preparacionMin ?? paso.perfil?.setupMin ?? 0);
    const cleanupMin = omitirSetupCleanup
      ? 0
      : (paso.cleanupOverrideMin ?? procesamientoCorte?.configuracion.limpiezaMin ?? paso.perfil?.cleanupMin ?? 0);
    const tiempoFijoMin =
      tiempoManualMin != null ? 0 : tiempoFijoEfectivoMin(paso);

    let runMin = 0;
    let fasesRun: import('../eta/motor/demanda-humana').FaseRun[] | undefined;

    if (procesamientoCorte) {
      if (tiempoManualMin != null) errores.push({ codigo: 'tiempo_manual_con_operaciones_corte', severidad: 'ERROR',
        mensaje: 'El tiempo manual total no puede reemplazar el desglose por herramientas. Desactivá una de las dos modalidades.',
        rutaPasoId: paso.rutaPasoId, familiaCodigo: paso.familiaCodigo });
      runMin = procesamientoCorte.runMin;
    } else if (tiempoManualMin != null) {
      runMin = tiempoManualMin;
    } else if (modoTiempo === 'T-1') {
      // Fijo: solo el tiempoFijo cuenta
      runMin = 0;
    } else if (modoTiempo === 'T-2') {
      // G-M5 — Productividad PROPIA del paso (típico de pasos M-0 manuales:
      // embalaje, conteo, lijado, modificacion_post, instalacion). Soporta:
      //
      //  1) `paramsPaso.horasEstimadas`: input absoluto en HORAS. El comercial
      //     o el modelador estiman directamente cuántas horas tarda el paso
      //     (independiente de cantidad). Útil para `diseno_grafico` y casos
      //     donde no hay productividad estable.
      //  2) `jobContext[campoOverride]` con `campoOverride = paramsPaso.campoHorasJobContext`:
      //     permite que el comercial sobrescriba en runtime (ej. T-4 INPUT_MANUAL
      //     queda cubierto vía este path: el comercial ingresa el valor del RIP
      //     del láser).
      //  3) `paramsPaso.productivityValue`: cantidad/hora del operario.
      //     `runMin = (cantidadEfectiva × multiplicadores) / productividad × 60`.
      //  4) Fallback: 0 (tiempo fijo y/o cleanup cubren el caso).
      const params = (paso.paramsPasoJson ?? {}) as Record<string, unknown>;
      const campoOverride =
        typeof params.campoHorasJobContext === 'string'
          ? params.campoHorasJobContext
          : null;
      const horasOverride = campoOverride
        ? Number((jobContext as Record<string, unknown>)[campoOverride])
        : NaN;
      const horasParams = Number(params.horasEstimadas ?? NaN);
      const productividadPropia = productividadPropiaEfectiva(params, paso);
      const modoCalculoT2 =
        typeof params.timeCalculationMode === 'string'
          ? params.timeCalculationMode
          : 'productivity';

      if (cantidadIngresada && (modoCalculoT2 === 'batch_time'
        ? !(Number(params.batchSize) > 0 && Number(params.batchTimeMin) > 0)
        : !(productividadPropia > 0))) {
        errores.push({ codigo: 'cantidad_manual_sin_ritmo', severidad: 'ERROR',
          mensaje: 'Configurá un ritmo mayor que cero para calcular el tiempo con la cantidad ingresada.',
          rutaPasoId: paso.rutaPasoId, familiaCodigo: paso.familiaCodigo });
      }
      if (!cantidadIngresada && Number.isFinite(horasOverride) && horasOverride > 0) {
        runMin = horasOverride * 60;
      } else if (!cantidadIngresada && Number.isFinite(horasParams) && horasParams > 0) {
        runMin = horasParams * 60;
      } else if (modoCalculoT2 === 'batch_time') {
        const minutosPorBloque = Number(params.batchTimeMin ?? 0);
        const cantidadPorBloque = Number(params.batchSize ?? 0);
        if (minutosPorBloque > 0 && cantidadPorBloque > 0) {
          let cantidadEfectiva = this.resolverCantidadProductividadPropia(
            paso,
            jobContext,
            nestingDispatch,
            materialPreliminar,
          );
          cantidadEfectiva = this.aplicarMultiplicadores(
            cantidadEfectiva,
            paso,
            jobContext,
          );
          runMin =
            Math.ceil(cantidadEfectiva / cantidadPorBloque) * minutosPorBloque;
        }
      } else if (productividadPropia > 0) {
        let cantidadEfectiva = this.resolverCantidadProductividadPropia(
          paso,
          jobContext,
          nestingDispatch,
          materialPreliminar,
        );
        cantidadEfectiva = this.aplicarMultiplicadores(
          cantidadEfectiva,
          paso,
          jobContext,
        );
        runMin = (cantidadEfectiva / productividadPropia) * 60;
      }
    } else if (
      modoTiempo === 'T-3' &&
      // El run propio del oficio lo declara la ficha (`primitivas.tiempoRun`)
      // y vive en el catálogo de primitivas. [P1: era la rama guillotina]
      primitivasDeFamilia(paso.familiaCodigo)?.tiempoRun
    ) {
      runMin = this.runPorPrimitivaTiempo(paso, jobContext);
      const codigo = primitivasDeFamilia(paso.familiaCodigo)?.tiempoRun;
      const desglose = codigo ? REGISTRO_FASES_RUN[codigo] : undefined;
      fasesRun = desglose?.(paso,jobContext,{
        resolverCantidad:(p,jc)=>this.resolverCantidad(p,jc,null),
      });
      // Una primitiva sin secuencia conocida no se presume autónoma.
      fasesRun ??= [{minutos:runMin,operario:true}];
    } else if (modoTiempo === 'T-3') {
      // Productividad del perfil — necesita: cantidad y productividad
      const productividad = Number(paso.perfil?.productivityValue ?? 0);
      if (productividad > 0) {
        // F.2.3 — Mecanismo de cantidad (nesting tiene prioridad si aplica).
        // Si la familia declara una magnitud propia del tiempo (láser/CNC por
        // recorrido, grabado por área), la resolvemos con el resolver
        // magnitud-aware; el resto sigue por `resolverCantidad` (comportamiento
        // idéntico al histórico para impresión/guillotina/laminado/etc.).
        let cantidadEfectiva = magnitudTiempoDefaultDeFamilia(
          paso.familiaCodigo,
        )
          ? this.resolverCantidadProductividadPropia(
              paso,
              jobContext,
              nestingDispatch,
              materialPreliminar,
            )
          : this.resolverCantidad(
              paso,
              jobContext,
              nestingDispatch,
              materialPreliminar,
            );
        // Para T-3 con shelf-rollo, la productividad suele estar en m²/h y la
        // cantidadCalculada del nesting está en metros lineales. Convertimos a m²
        // multiplicando por el ancho útil del rollo (que viene en el sustrato).
        if (
          (nestingDispatch?.algorithm === 'shelf-rollo' ||
            nestingDispatch?.algorithm === 'maxrects-rollo' ||
            nestingDispatch?.algorithm === 'secuencial-rollo') &&
          paso.perfil?.productivityUnit === 'M2_H'
        ) {
          const ancho =
            nestingDispatch.visualConfig?.usableArea.widthMm != null
              ? nestingDispatch.visualConfig.usableArea.widthMm / 1000
              : nestingDispatch.substrates[0]?.kind === 'roll'
                ? nestingDispatch.substrates[0].widthMm / 1000
                : 0;
          cantidadEfectiva = nestingDispatch.cantidadCalculada * ancho; // m_lin × ancho_m = m²
        }
        // Una máquina cuya productividad está expresada en metros por minuto
        // trabaja sobre el largo REAL consumido del rollo. El mecanismo de
        // cantidad del laminado hereda pliegos impresos para saber qué montar,
        // pero esos pliegos no son metros: usar esa cantidad hacía que 50
        // pliegos se interpretaran como 50 m. El nesting es la fuente física
        // correcta y ya incluye las pasadas de cara y contracara.
        if (
          (nestingDispatch?.algorithm === 'shelf-rollo' ||
            nestingDispatch?.algorithm === 'maxrects-rollo' ||
            nestingDispatch?.algorithm === 'secuencial-rollo') &&
          paso.perfil?.productivityUnit === 'M_MIN'
        ) {
          cantidadEfectiva =
            (nestingDispatch.machineRunLengthMm ??
              nestingDispatch.consumedLengthMm ??
              0) / 1000;
        }
        // F.2.6 — aplicar multiplicadores activos después de normalizar la
        // unidad efectiva. En rollo M2_H, hacerlo antes se perdía al convertir
        // metros lineales a m².
        cantidadEfectiva = this.aplicarMultiplicadores(
          cantidadEfectiva,
          paso,
          jobContext,
        );
        runMin = this.calcularTiempoRunPorProductividad(
          cantidadEfectiva,
          productividad,
          paso,
          jobContext,
          nestingDispatch,
        );
      }
    }

    // Una merma operativa de impresión significa pasadas reales adicionales:
    // consume tiempo de corrida, pero no repite setup, cleanup ni bloques
    // fijos. El output productivo sigue siendo la cantidad buena solicitada.
    const runMinTrabajo = runMin;
    const mermaOperativaPct =
      tiempoManualMin == null &&
      paso.maquina &&
      PRINTER_TEMPLATES_WITH_MACHINE_CONSUMABLES.has(paso.maquina.plantilla)
        ? porcentajeMermaOperativaImpresion(paso)
        : 0;
    const desgloseRun = desglosarMermaOperativa(
      runMinTrabajo,
      mermaOperativaPct,
    );
    runMin = desgloseRun.cantidadTotal;
    if (fasesRun && runMinTrabajo > 0 && runMin !== runMinTrabajo)
      fasesRun = fasesRun.map(f=>({...f,minutos:f.minutos*runMin/runMinTrabajo}));

    // Por defecto el tiempo del paso se factura en minutos ENTEROS (ceil): un
    // trabajo de 1 hoja y uno de 40 pagan el mismo minuto de máquina, y el precio
    // por hoja salta mucho a cantidades bajas. El centro de copiado activa
    // `jobContext.tiempoReal` para cobrar el tiempo REAL (fraccionado, sin ceil),
    // así el precio por hoja es estable; el piso por trabajo, si lo quiere, lo da
    // el setup/cleanup configurable del módulo.
    const totalCrudoMin = setupMin + runMin + cleanupMin + tiempoFijoMin;
    const ctxTiempo = jobContext as Record<string, unknown>;
    const trabajoMin =
      ctxTiempo.tiempoReal === true ? totalCrudoMin : Math.ceil(procesamientoCorte ? Math.round(totalCrudoMin * 1e8) / 1e8 : totalCrudoMin);

    // F.2.10 — Tarifa horaria. Prioridad:
    //   1. Centro de costo principal de la máquina.
    //   2. Centro de costo manual del paso cuando no hay máquina.
    let tarifaHora = 0;
    const centroCosto = this.resolveCentroCostoPaso(paso);
    if (centroCosto.id) {
      const tarifaCentro = tarifasMap.get(centroCosto.id) as
        | { tarifa: unknown }
        | undefined;
      if (tarifaCentro != null) {
        tarifaHora = Number(tarifaCentro.tarifa);
      }
    }

    if (trabajoMin > 0 && !centroCosto.id) {
      errores.push({
        codigo: 'centro_costo_paso_faltante',
        severidad: 'ERROR',
        mensaje:
          'El paso no tiene centro de costo aplicable para calcular su tarifa.',
        rutaPasoId: paso.rutaPasoId,
        rutaPasoOrden: paso.rutaPasoOrden,
        familiaCodigo: paso.familiaCodigo,
        sugerencia:
          'Asigná una máquina con centro de costo principal o elegí un centro de costo horario en la configuración del paso.',
      });
    } else if (
      trabajoMin > 0 &&
      centroCosto.id &&
      !tarifasMap.has(centroCosto.id)
    ) {
      errores.push({
        codigo: 'centro_costo_sin_tarifa_publicada',
        severidad: 'ERROR',
        mensaje: `El centro de costo ${centroCosto.nombre ?? centroCosto.id} no tiene tarifa publicada para ${periodo}.`,
        rutaPasoId: paso.rutaPasoId,
        rutaPasoOrden: paso.rutaPasoOrden,
        familiaCodigo: paso.familiaCodigo,
        contexto: {
          centroCostoId: centroCosto.id,
          centroCostoNombre: centroCosto.nombre,
        },
        sugerencia:
          'Calculá y publicá la tarifa del centro de costo para el período antes de cotizar.',
      });
    }
    // El paso paga la fracción de la capacidad del centro que ocupó, a la
    // tarifa del centro —una sola, con sueldos, energía, amortización y la
    // estructura absorbida adentro—.
    //
    // Hasta 2026-07-28 la mano de obra se descontaba del run "porque el
    // operario no está mientras la máquina corre sola". Se revirtió: la
    // dedicación del empleado YA decidió qué parte de su sueldo carga este
    // centro, y sacarla del run no la manda a otro lado, la hace desaparecer.
    // Peor: era irrecuperable por construcción. Un centro de 120 h que absorbe
    // $900.000 de sueldos necesitaría 1.440 setups de 5 min para recuperarlos
    // —o sea, el mes entero preparando y sin imprimir un minuto—.
    // Ver docs/hora-hombre-setup-cleanup-diseno.md §Reversión.
    //
    // Dotación: multiplica sólo donde la capacidad se mide en horas-hombre, o
    // sea en los pasos sin máquina. Dos personas media hora consumen una hora
    // de las del centro. Con máquina no multiplica: la capacidad son
    // horas-máquina y la máquina es una sola, la atiendan uno o cuatro.
    const tieneMaquina = paso.maquina?.centroCostoPrincipalId != null;
    const dotacionOperarios = Math.max(
      1,
      Math.round(paso.dotacionOperarios ?? 1),
    );
    const costo =
      (trabajoMin / 60) * tarifaHora * (tieneMaquina ? 1 : dotacionOperarios);

    // Bloques de tiempo extra: preparación, traslado. Van DESPUÉS del trabajo
    // porque heredan de él (centro y dotación) cuando no declaran los suyos.
    // Sus minutos entran a `totalMin` —la ETA los cuenta— y su costo sale
    // aparte: el desglose los muestra bajo "Cargos".
    const tiemposExtra = this.calcularTiemposExtra(
      paso,
      { centroCosto, tarifaHora, dotacionOperarios, tieneMaquina },
      tarifasMap,
      periodo,
      errores,
    );
    const extraMin = tiemposExtra.reduce(
      (acc, bloque) => acc + bloque.minutos,
      0,
    );

    return {
      setupMin,
      runMin,
      ...(procesamientoCorte ? { procesamientoCorte: { ...procesamientoCorte, redondeo: ctxTiempo.tiempoReal === true ? 'EXACTO' as const : 'MINUTO' as const } } : {}),
      ...(desgloseRun.cantidadMerma > 0
        ? {
            runTrabajoMin: desgloseRun.cantidadTrabajo,
            runMermaMin: desgloseRun.cantidadMerma,
            mermaOperativaPct: desgloseRun.porcentaje,
          }
        : {}),
      cleanupMin,
      tiempoFijoMin,
      extraMin,
      ...(fasesRun ? {fasesRun} : {}),
      ...(paso.maquina ? { operacionMaquina: leerModoOperacionMaquina(paso.maquina.parametrosTecnicosJson?.operacionMaquina) } : {}),
      demandaHumana: demandaDesdeTiempo({
        totalMin: trabajoMin + extraMin, setupMin, runMin, cleanupMin,
        tiempoFijoMin, tiemposExtra, dotacionOperarios,
        maquinaId: paso.maquina?.id ?? null, fasesRun, procesamientoCorte,
        operacionMaquina: leerModoOperacionMaquina(paso.maquina?.parametrosTecnicosJson?.operacionMaquina),
      }),
      totalMin: trabajoMin + extraMin,
      centroCostoId: centroCosto.id,
      centroCostoNombre: centroCosto.nombre,
      // Máquina que ejecutó el paso: base del ruteo a estaciones por máquina/
      // tecnología (docs/estaciones-reglas-diseno.md). Null en pasos sin máquina.
      maquinaId: paso.maquina?.id ?? null,
      tarifaHora,
      dotacionOperarios,
      costo,
      tiemposExtra,
      ...(tiempoManualMin != null
        ? { origenTiempo: 'manual_comercial' as const }
        : {}),
    };
  }

  /**
   * Calcula los bloques de tiempo extra del paso (`tiempo-extra.ts`).
   *
   * Cada bloque puede declarar su propio centro de costo y su propia dotación;
   * si no lo hace, hereda los del paso. La dotación del bloque **siempre**
   * multiplica: un traslado o una preparación son trabajo humano, no runtime
   * de máquina (por eso no se aplica la excepción de `tieneMaquina`).
   */
  private calcularTiemposExtra(
    paso: PasoCargado,
    base: {
      centroCosto: { id: string | null; nombre: string | null };
      tarifaHora: number;
      dotacionOperarios: number;
      tieneMaquina: boolean;
    },
    tarifasMap: Map<string, unknown>,
    periodo: string,
    errores: ErrorMotor[],
  ): TiempoExtraEjecutado[] {
    const bloques = leerTiemposExtra(paso.paramsPasoJson);
    if (bloques.length === 0) return [];
    return bloques.map((bloque) => {
      const centroId = bloque.centroCostoId ?? base.centroCosto.id;
      let tarifaHora = 0;
      let centroNombre: string | null = null;
      if (centroId && centroId === base.centroCosto.id) {
        tarifaHora = base.tarifaHora;
        centroNombre = base.centroCosto.nombre;
      } else if (centroId) {
        const tarifaCentro = tarifasMap.get(centroId) as
          | { tarifa: unknown; nombre?: string | null }
          | undefined;
        if (tarifaCentro != null) {
          tarifaHora = Number(tarifaCentro.tarifa);
          centroNombre = tarifaCentro.nombre ?? null;
        }
      }
      if (!centroId) {
        errores.push({
          codigo: 'tiempo_extra_sin_centro_costo',
          severidad: 'ERROR',
          mensaje: `El tiempo extra "${bloque.etiqueta}" no tiene centro de costo para tarifarse.`,
          rutaPasoId: paso.rutaPasoId,
          rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          sugerencia:
            'Elegí un centro horario en el bloque, o asignale uno al paso.',
        });
      } else if (!tarifasMap.has(centroId)) {
        // Nunca $0 en silencio: un bloque sin tarifa corta la cotización igual
        // que un paso sin tarifa.
        errores.push({
          codigo: 'centro_costo_sin_tarifa_publicada',
          severidad: 'ERROR',
          mensaje: `El centro de costo del tiempo extra "${bloque.etiqueta}" no tiene tarifa publicada para ${periodo}.`,
          rutaPasoId: paso.rutaPasoId,
          rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          contexto: { centroCostoId: centroId },
          sugerencia:
            'Calculá y publicá la tarifa del centro de costo para el período antes de cotizar.',
        });
      }
      const dotacion = Math.max(
        1,
        Math.round(
          bloque.dotacion ?? (base.tieneMaquina ? 1 : base.dotacionOperarios),
        ),
      );
      return {
        id: bloque.id,
        etiqueta: bloque.etiqueta,
        minutos: bloque.minutos,
        centroCostoId: centroId,
        centroCostoNombre: centroNombre,
        tarifaHora,
        dotacionOperarios: dotacion,
        costo: (bloque.minutos / 60) * tarifaHora * dotacion,
      };
    });
  }

  /**
   * Tiempo manual del paso (docs/tiempo-manual-por-paso-diseno.md): si el paso
   * habilita `paramsPasoJson.tiempoManual`, lee los minutos que el comercial
   * ingresó en `jobContext.tiempoManualMin_<configPasoId>`.
   *
   * Devuelve null cuando no aplica o no hay valor válido (> 0) — el paso cae
   * al cálculo estándar de su modoTiempo. Si el config lo marca `obligatorio`
   * y falta el valor, emite `tiempo_manual_requerido` (corta la cotización);
   * el sheet bloquea antes, esto es defensa en profundidad.
   */
  private resolverTiempoManualMin(
    paso: PasoCargado,
    jobContext: JobContext,
    errores: ErrorMotor[],
  ): number | null {
    const params = (paso.paramsPasoJson ?? {}) as Record<string, unknown>;
    const config = params.tiempoManual as TiempoManualConfig | undefined;
    if (!config || typeof config !== 'object' || config.habilitado !== true) {
      return null;
    }

    const clave = `tiempoManualMin_${paso.configPasoId}`;
    const valor = Number((jobContext as Record<string, unknown>)[clave]);
    if (Number.isFinite(valor) && valor > 0) {
      return valor;
    }

    if (config.obligatorio === true) {
      const nombrePaso =
        paso.nombreVisible?.trim() || this.humanizarCodigo(paso.familiaCodigo);
      errores.push({
        codigo: 'tiempo_manual_requerido',
        severidad: 'ERROR',
        mensaje: `El paso ${nombrePaso} requiere que el comercial ingrese el tiempo estimado.`,
        rutaPasoId: paso.rutaPasoId,
        rutaPasoOrden: paso.rutaPasoOrden,
        familiaCodigo: paso.familiaCodigo,
        contexto: { configPasoId: paso.configPasoId, clave },
        sugerencia:
          'Ingresá el tiempo estimado del paso en el cotizador antes de agregar el producto.',
      });
    }
    return null;
  }

  private resolveCentroCostoPaso(paso: PasoCargado): {
    id: string | null;
    nombre: string | null;
  } {
    if (paso.maquina?.centroCostoPrincipalId) {
      return {
        id: paso.maquina.centroCostoPrincipalId,
        nombre: paso.maquina.centroCostoPrincipalNombre ?? null,
      };
    }
    return {
      id: paso.centroCostoId,
      nombre: paso.centroCosto?.nombre ?? null,
    };
  }

  private buildNestingCostingPreview(
    nestingDispatch: NestingDispatchResult,
    materiales: MaterialEjecutado[],
  ): NestingCostingPreview | undefined {
    const substrate = nestingDispatch.substrates[0];
    if (!substrate) return undefined;

    const materialConCosteo = materiales.find(
      (material) => material.detalleCosteoNesting,
    );
    const materialPrincipal =
      materialConCosteo ??
      materiales.find(
        (material) =>
          material.modoSeleccion !== 'MAQUINA_CONSUMIBLE' &&
          material.modoSeleccion !== 'MAQUINA_DESGASTE',
      ) ??
      materiales[0];

    const detail = materialConCosteo?.detalleCosteoNesting;
    const strategy =
      detail?.strategy ??
      (nestingDispatch.algorithm === 'shelf-rollo' ||
      nestingDispatch.algorithm === 'maxrects-rollo' ||
      nestingDispatch.algorithm === 'secuencial-rollo'
        ? 'consumed-length'
        : materialPrincipal?.estrategiaCosto === 'simple'
          ? 'simple'
          : undefined);

    if (
      strategy !== 'simple' &&
      strategy !== 'm2-exact' &&
      strategy !== 'consumed-length' &&
      strategy !== 'plate-segments'
    ) {
      return undefined;
    }

    const widthMm = substrate.widthMm;
    const heightMm =
      substrate.kind === 'roll' ? substrate.lengthMm : substrate.heightMm;
    const totalAreaMm2 =
      nestingDispatch.substrates.reduce((acc, sub) => {
        if (sub.kind === 'roll') return acc + sub.widthMm * sub.lengthMm;
        return acc + sub.widthMm * sub.heightMm * sub.count;
      }, 0) || widthMm * heightMm;
    const placedAreaMm2 = nestingDispatch.placements.reduce(
      (acc, placement) => acc + placement.widthMm * placement.heightMm,
      0,
    );

    if (strategy === 'm2-exact') {
      return {
        strategy,
        label: 'm² exactos de piezas',
        chargedAreaMm2: placedAreaMm2,
        wasteAreaMm2: 0,
      };
    }

    if (strategy === 'consumed-length') {
      if (substrate.kind === 'sheet' && detail?.units?.length) {
        const perSubstrate = detail.units.flatMap((unit) => {
          const unitSubstrate =
            nestingDispatch.substrates[unit.index] ?? substrate;
          if (unitSubstrate.kind !== 'sheet') return [];
          const chargedRatio = Math.max(
            0,
            Math.min(1, unit.occupationPct / 100),
          );
          const { longSideMm } = resolvePlateAxes(unitSubstrate);
          const chargedLengthMm = longSideMm * chargedRatio;
          const chargedAreaMm2 =
            unitSubstrate.widthMm * unitSubstrate.heightMm * chargedRatio;
          const placedAreaUnitMm2 = nestingDispatch.placements
            .filter(
              (placement) => (placement.substrateIndex ?? 0) === unit.index,
            )
            .reduce(
              (acc, placement) => acc + placement.widthMm * placement.heightMm,
              0,
            );
          return [
            {
              index: unit.index,
              chargedRatio,
              chargedLengthMm,
              chargedAreaMm2,
              chargedBounds: chargedBoundsAlongPlateLongAxis(
                unitSubstrate,
                chargedLengthMm,
              ),
              wasteAreaMm2: Math.max(0, chargedAreaMm2 - placedAreaUnitMm2),
              segmentAppliedPct: null,
            },
          ];
        });
        const lastPreview = perSubstrate[perSubstrate.length - 1];
        return {
          strategy,
          label: 'largo consumido del sustrato',
          chargedLengthMm: lastPreview?.chargedLengthMm,
          chargedRatio: lastPreview?.chargedRatio,
          chargedAreaMm2: perSubstrate.reduce(
            (total, unit) => total + unit.chargedAreaMm2,
            0,
          ),
          chargedBounds: lastPreview?.chargedBounds,
          wasteAreaMm2: perSubstrate.reduce(
            (total, unit) => total + unit.wasteAreaMm2,
            0,
          ),
          perSubstrate,
        };
      }
      const chargedLengthMm =
        nestingDispatch.consumedLengthMm ??
        nestingDispatch.metricasRaw.largoConsumidoMm ??
        (substrate.kind === 'sheet'
          ? resolvePlateAxes(substrate).longSideMm
          : heightMm);
      const longSideMm =
        substrate.kind === 'sheet'
          ? resolvePlateAxes(substrate).longSideMm
          : heightMm;
      const shortSideMm =
        substrate.kind === 'sheet'
          ? resolvePlateAxes(substrate).shortSideMm
          : widthMm;
      const ratio =
        longSideMm > 0 ? Math.min(1, chargedLengthMm / longSideMm) : 0;
      const chargedAreaMm2 = shortSideMm * chargedLengthMm;
      return {
        strategy,
        label:
          substrate.kind === 'roll'
            ? 'largo consumido del rollo'
            : 'largo consumido del sustrato',
        chargedLengthMm,
        chargedRatio: ratio,
        chargedAreaMm2,
        chargedBounds:
          substrate.kind === 'sheet'
            ? chargedBoundsAlongPlateLongAxis(substrate, chargedLengthMm)
            : {
                xMm: 0,
                yMm: 0,
                widthMm,
                heightMm: chargedLengthMm,
              },
        wasteAreaMm2: Math.max(0, chargedAreaMm2 - placedAreaMm2),
      };
    }

    if (strategy === 'plate-segments') {
      const perSubstrate = (detail?.units ?? []).map((unit) => {
        const unitSubstrate =
          nestingDispatch.substrates[unit.index] ?? substrate;
        const unitHeightMm =
          unitSubstrate.kind === 'roll'
            ? unitSubstrate.lengthMm
            : unitSubstrate.heightMm;
        const unitAreaMm2 = unitSubstrate.widthMm * unitHeightMm;
        const segmentAppliedPct = unit.segmentApplied ?? 100;
        const chargedRatio = segmentAppliedPct / 100;
        const chargedAreaMm2 = unitAreaMm2 * chargedRatio;
        const placedAreaUnitMm2 = nestingDispatch.placements
          .filter((placement) => (placement.substrateIndex ?? 0) === unit.index)
          .reduce(
            (acc, placement) => acc + placement.widthMm * placement.heightMm,
            0,
          );
        return {
          index: unit.index,
          chargedRatio,
          chargedLengthMm:
            unitSubstrate.kind === 'sheet'
              ? resolvePlateAxes(unitSubstrate).longSideMm * chargedRatio
              : unitHeightMm * chargedRatio,
          chargedAreaMm2,
          chargedBounds:
            unitSubstrate.kind === 'sheet'
              ? chargedBoundsAlongPlateLongAxis(
                  unitSubstrate,
                  resolvePlateAxes(unitSubstrate).longSideMm * chargedRatio,
                )
              : {
                  xMm: 0,
                  yMm: 0,
                  widthMm: unitSubstrate.widthMm,
                  heightMm: unitHeightMm * chargedRatio,
                },
          wasteAreaMm2: Math.max(0, chargedAreaMm2 - placedAreaUnitMm2),
          segmentAppliedPct,
        };
      });
      const lastPreview = perSubstrate[perSubstrate.length - 1];
      const segmentAppliedPct =
        lastPreview?.segmentAppliedPct ??
        detail?.lastUnit?.segmentApplied ??
        (detail && detail.fullUnits > 0 && !detail.lastUnit ? 100 : null);
      const chargedRatio = lastPreview?.chargedRatio ?? 1;
      const chargedAreaMm2 = perSubstrate.length
        ? perSubstrate.reduce((total, unit) => total + unit.chargedAreaMm2, 0)
        : totalAreaMm2 * chargedRatio;
      return {
        strategy,
        label: 'segmentos de placa',
        chargedRatio,
        chargedAreaMm2,
        chargedBounds:
          lastPreview?.chargedBounds ??
          (substrate.kind === 'sheet'
            ? chargedBoundsAlongPlateLongAxis(
                substrate,
                resolvePlateAxes(substrate).longSideMm * chargedRatio,
              )
            : {
                xMm: 0,
                yMm: 0,
                widthMm,
                heightMm: heightMm * chargedRatio,
              }),
        wasteAreaMm2: perSubstrate.length
          ? perSubstrate.reduce(
              (total, unit) => total + (unit.wasteAreaMm2 ?? 0),
              0,
            )
          : Math.max(0, chargedAreaMm2 - placedAreaMm2),
        segmentAppliedPct,
        perSubstrate,
      };
    }

    return {
      strategy: 'simple',
      label: 'costeo simple del material',
    };
  }

  // FRONTERA-NESTING: el laminado en rollo (estrategia declarada) nestea
  // sólo si su film va por metro lineal. [Etapa F2]
  private debeCalcularNestingLaminado(paso: PasoCargado): boolean {
    return (
      estrategiaNestingDeFamilia(paso.familiaCodigo) === 'laminado_rollo' &&
      paso.slots.some(
        (slot) =>
          slot.slotCodigo === 'film' && slot.formula === 'por_metro_lineal',
      )
    );
  }

  /**
   * El laminado doble faz son dos PASADAS sobre los mismos pliegos físicos.
   * `duplicarJobContextPorCaras` duplica las piezas comerciales, pero esta
   * familia nestea el output heredado `pliegos_impresos`; por diseño no debemos
   * modificar ese output porque también representa el papel comprado.
   *
   * Por eso repetimos exclusivamente el consumo del laminado: largo de film,
   * área usada/desperdiciada y placements de la segunda cara. El recorrido de
   * máquina queda separado y depende del perfil: una laminadora doble recorre
   * una vez; una simple necesita dos pasadas. Setup/cleanup se calculan una sola
   * vez a nivel paso y los pliegos de impresión permanecen intactos.
   */
  private aplicarPasadasLaminadoPorCaras(
    paso: PasoCargado,
    jobContext: JobContext,
    nesting: NestingDispatchResult | null,
  ): NestingDispatchResult | null {
    if (
      !nesting ||
      estrategiaNestingDeFamilia(paso.familiaCodigo) !== 'laminado_rollo'
    ) {
      return nesting;
    }

    const pasadas = Number(
      (jobContext as Record<string, unknown>)[KEY_CARAS_DUPLICADAS] ?? 1,
    );
    if (!Number.isInteger(pasadas) || pasadas <= 1) return nesting;

    const largoBaseMm = Number(nesting.consumedLengthMm ?? 0);
    if (!(largoBaseMm > 0)) return nesting;

    const detallePerfil = this.asRecord(paso.perfil?.detalleJson);
    const pasadasConfiguradas = Number(detallePerfil.pasadasDobleFaz ?? 2);
    const pasadasMaquina = pasadasConfiguradas === 1 ? 1 : 2;

    const placements = Array.from({ length: pasadas }, (_, pasada) =>
      nesting.placements.map((placement) => ({
        ...placement,
        yMm: placement.yMm + pasada * largoBaseMm,
      })),
    ).flat();
    const escalar = (valor: number | undefined) =>
      typeof valor === 'number' ? valor * pasadas : valor;

    return {
      ...nesting,
      cantidadCalculada: nesting.cantidadCalculada * pasadas,
      consumedLengthMm: largoBaseMm * pasadas,
      machineRunLengthMm: largoBaseMm * pasadasMaquina,
      substrates: nesting.substrates.map((substrate) =>
        substrate.kind === 'roll'
          ? { ...substrate, lengthMm: substrate.lengthMm * pasadas }
          : substrate,
      ),
      placements,
      piezasAcomodadas: nesting.piezasAcomodadas * pasadas,
      metricasRaw: {
        ...nesting.metricasRaw,
        areaUtilMm2: nesting.metricasRaw.areaUtilMm2 * pasadas,
        areaTotalMm2: nesting.metricasRaw.areaTotalMm2 * pasadas,
        consumedLengthMm: escalar(nesting.metricasRaw.consumedLengthMm),
        wasteAreaM2: escalar(nesting.metricasRaw.wasteAreaM2),
      },
      visualConfig: nesting.visualConfig
        ? {
            ...nesting.visualConfig,
            usableArea: {
              ...nesting.visualConfig.usableArea,
              heightMm: nesting.visualConfig.usableArea.heightMm * pasadas,
            },
            printableArea: nesting.visualConfig.printableArea
              ? {
                  ...nesting.visualConfig.printableArea,
                  heightMm:
                    nesting.visualConfig.printableArea.heightMm * pasadas,
                }
              : undefined,
          }
        : undefined,
    };
  }

  /** Paso que se activó pero se cortó por error: cotiza en 0. La forma la
   *  comparten todos los guards de nesting y el de perfil incompatible. */
  private pasoAbortado(paso: PasoCargado): PasoEjecutado {
    return {
      rutaPasoId: paso.rutaPasoId,
      rutaPasoOrden: paso.rutaPasoOrden,
      familiaCodigo: paso.familiaCodigo,
      configPasoId: paso.configPasoId,
      activado: true,
      costoTotal: 0,
    };
  }

  /** ¿El área tiene un sustrato con dimensiones (rollo con ancho útil o pliego
   *  con medidas)? Si lo tiene y aun así no hubo layout, una pieza no entra y
   *  el guard corta; si no, se mantiene el fallback silencioso. */
  private areaTieneSustratoResoluble(
    paso: PasoCargado,
    jobContext: JobContext,
    material: MaterialResueltoParaNestingConfig | null,
  ): boolean {
    const nestConfig = resolveNestingConfig(
      paso,
      this.getJobContextParaNesting(paso, jobContext),
      material,
    );
    const anchoUtilRolloMm =
      nestConfig.rollWidthMm != null
        ? nestConfig.rollWidthMm -
          nestConfig.margins.leftMm -
          nestConfig.margins.rightMm
        : null;
    const tieneSustratoRollo = (anchoUtilRolloMm ?? 0) > 0;
    const tieneSustratoPliego =
      (nestConfig.sheetWidthMm ?? 0) > 0 && (nestConfig.sheetHeightMm ?? 0) > 0;

    // El nesting vectorial de CNC/láser trabaja sobre una placa comprada, no
    // sobre un rollo. Si la herencia del material no pudo resolverse,
    // `rollWidthMm` puede contener como fallback el ancho útil de la máquina;
    // tratarlo como sustrato producía el mensaje absurdo de que una pieza de
    // 254 mm no entraba en 1.000 mm. En ese caso dejamos que la validación de
    // materiales informe la placa faltante con el diagnóstico correcto.
    if (estrategiaNestingDeFamilia(paso.familiaCodigo) === 'irregular_placa') {
      return material != null && tieneSustratoPliego;
    }
    return tieneSustratoRollo || tieneSustratoPliego;
  }

  private errorPiezaNoEntraEnSustrato(
    paso: PasoCargado,
    jobContext: JobContext,
    config: NestingConfigResolved,
  ): ErrorMotor {
    const piezas = jobContext.piezas ?? [];
    const anchoUtilRolloMm =
      config.rollWidthMm != null
        ? Math.max(
            0,
            config.rollWidthMm - config.margins.leftMm - config.margins.rightMm,
          )
        : null;
    // Una placa resuelta tiene prioridad sobre el fallback genérico de ancho.
    // Esto evita describir MDF/PVC como rollo cuando la máquina también declara
    // `anchoUtil`.
    const tieneSustratoPliego =
      (config.sheetWidthMm ?? 0) > 0 && (config.sheetHeightMm ?? 0) > 0;
    const esRollo =
      !tieneSustratoPliego && anchoUtilRolloMm != null && anchoUtilRolloMm > 0;
    const limiteAnchoMm = esRollo
      ? anchoUtilRolloMm
      : (config.sheetWidthMm ?? 0);
    const limiteAltoMm = esRollo ? null : (config.sheetHeightMm ?? null);

    // Lado que restringe el encaje: con rotación permitida basta que el lado
    // menor entre en el ancho útil; sin rotación es el ancho declarado.
    const ladoRestrictivo = (p: { anchoMm: number; altoMm: number }) =>
      config.allowRotation ? Math.min(p.anchoMm, p.altoMm) : p.anchoMm;
    const piezaOfensora =
      piezas
        .filter((p) => ladoRestrictivo(p) > limiteAnchoMm)
        .sort((a, b) => ladoRestrictivo(b) - ladoRestrictivo(a))[0] ??
      piezas.sort((a, b) => ladoRestrictivo(b) - ladoRestrictivo(a))[0] ??
      null;

    const detalleSustrato = esRollo
      ? `ancho útil del sustrato ${limiteAnchoMm}mm`
      : `sustrato ${limiteAnchoMm}×${limiteAltoMm ?? '?'}mm`;
    const detallePieza = piezaOfensora
      ? `La pieza de ${piezaOfensora.anchoMm}×${piezaOfensora.altoMm}mm`
      : 'Una de las piezas';

    return {
      codigo: 'pieza_no_entra_en_sustrato',
      severidad: 'ERROR',
      mensaje: `${detallePieza} no entra en el ${detalleSustrato}. Activá el panelizado para dividirla o elegí un sustrato más ancho.`,
      rutaPasoId: paso.rutaPasoId,
      rutaPasoOrden: paso.rutaPasoOrden,
      familiaCodigo: paso.familiaCodigo,
      contexto: {
        limiteAnchoMm,
        limiteAltoMm,
        allowRotation: config.allowRotation,
        panelizadoActivo: config.panelizado?.enabled ?? false,
        piezaAnchoMm: piezaOfensora?.anchoMm ?? null,
        piezaAltoMm: piezaOfensora?.altoMm ?? null,
      },
      sugerencia:
        'Activá el panelizado en la configuración del paso para dividir la pieza, o usá un sustrato/rollo más ancho.',
    };
  }

  /** Guard genérico para familias de tenant que acomodan: no hay un
   *  diagnóstico específico como en las del sistema, pero al menos nombra la
   *  superficie y evita que un paso mal configurado cotice en silencio. */
  private errorMontajeSinNesting(
    paso: PasoCargado,
    jobContext: JobContext,
    materialResuelto?: {
      atributosVarianteJson?: Record<string, unknown> | null;
    } | null,
  ): ErrorMotor {
    const params =
      paso.paramsPasoJson && typeof paso.paramsPasoJson === 'object'
        ? (paso.paramsPasoJson as Record<string, unknown>)
        : {};
    const fuente =
      typeof params.fuentePiezasMontaje === 'string'
        ? params.fuentePiezasMontaje
        : 'piezas_jobcontext';
    const ctx = jobContext as Record<string, unknown>;
    const hayPliegos =
      Number(ctx.pliegos_impresos ?? ctx.pliegos_calculados ?? 0) > 0;

    if (fuente === 'pliegos_impresos' && !hayPliegos) {
      return {
        codigo: 'montaje_sin_pliegos_para_montar',
        severidad: 'ERROR',
        mensaje:
          'El montaje toma las piezas de "Pliegos impresos", pero el paso de impresión previo no publicó pliegos (imprime en rollo/por área). Cambiá la fuente de piezas del montaje a "Piezas del job".',
        rutaPasoId: paso.rutaPasoId,
        rutaPasoOrden: paso.rutaPasoOrden,
        familiaCodigo: paso.familiaCodigo,
        contexto: { fuentePiezasMontaje: fuente },
        sugerencia:
          'En la config del paso de montaje, seteá "Fuente de piezas" en "Piezas del job", o asegurate de que el paso previo imprima sobre pliegos.',
      };
    }

    // La causa más común en la práctica: el material del slot resolvió pero
    // su variante no declara medidas (una carga de tarifa por m² en vez de
    // la presentación en hoja) — sin ancho×alto no hay hoja que nestear.
    const attrs = materialResuelto?.atributosVarianteJson ?? null;
    const hojaAnchoMm = Number(attrs?.anchoMm ?? 0);
    const hojaAltoMm = Number(attrs?.altoMm ?? attrs?.largoMm ?? 0);
    const sinMedidas = attrs != null && !(hojaAnchoMm > 0 && hojaAltoMm > 0);

    // Pieza más grande que la hoja (ni rotada entra): el montaje todavía no
    // sabe partir en paños — decirlo con la medida real es accionable;
    // "no encontró piezas ni sustrato" era mentira en este caso.
    if (!sinMedidas && hojaAnchoMm > 0 && hojaAltoMm > 0) {
      // Mismo espejo que buildJobContextPiezas: con fuente `piezas_visibles`
      // el montaje corta a la MEDIDA TERMINADA, no a la lona agrandada.
      const visibles = jobContext.piezasVisibles ?? [];
      const piezasCtx =
        fuente === 'piezas_visibles' && visibles.length > 0
          ? visibles
          : (jobContext.piezas ?? []);
      const noEntra = piezasCtx.find((p) => {
        const entraDerecha = p.anchoMm <= hojaAnchoMm && p.altoMm <= hojaAltoMm;
        const entraRotada = p.altoMm <= hojaAnchoMm && p.anchoMm <= hojaAltoMm;
        return !(entraDerecha || entraRotada);
      });
      if (noEntra) {
        const nestingCfg = this.asRecord(params.nestingConfig);
        const panelizadoActivo =
          this.asRecord(nestingCfg.panelizado).enabled === true;
        return {
          codigo: 'montaje_pieza_mas_grande_que_hoja',
          severidad: 'ERROR',
          mensaje: `La pieza de ${Math.round(noEntra.anchoMm)}×${Math.round(noEntra.altoMm)}mm no entra en la hoja de ${Math.round(hojaAnchoMm)}×${Math.round(hojaAltoMm)}mm ni rotada${
            panelizadoActivo
              ? ', y ni partida en paños entra (revisá la junta y el eje del panelizado)'
              : ''
          }.`,
          rutaPasoId: paso.rutaPasoId,
          rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          contexto: {
            piezaAnchoMm: noEntra.anchoMm,
            piezaAltoMm: noEntra.altoMm,
            hojaAnchoMm,
            hojaAltoMm,
            panelizadoActivo,
          },
          sugerencia: panelizadoActivo
            ? 'Usá un material con hoja más grande, o revisá el panelizado del paso (eje fijo o junta muy grande pueden impedir la partición).'
            : 'Activá el panelizado del paso para dividir la pieza en paños, o usá un material con hoja más grande.',
        };
      }
    }

    if (sinMedidas) {
      return {
        codigo: 'montaje_material_sin_medidas',
        severidad: 'ERROR',
        mensaje:
          'La variante elegida para el material de montaje no declara medidas de hoja (ancho × alto): el motor no sabe de qué hoja cortar. Suele pasar al elegir una carga de precio por m² en vez de la presentación en hoja.',
        rutaPasoId: paso.rutaPasoId,
        rutaPasoOrden: paso.rutaPasoOrden,
        familiaCodigo: paso.familiaCodigo,
        contexto: { fuentePiezasMontaje: fuente },
        sugerencia:
          'Elegí la variante con presentación "hoja" (con ancho y alto cargados), o completá las medidas de la variante en Inventario.',
      };
    }

    return {
      codigo: 'montaje_sin_nesting',
      severidad: 'ERROR',
      mensaje:
        'El montaje sobre material no pudo calcular el nesting: no encontró piezas para montar ni un sustrato con dimensiones. Revisá el material del montaje y la fuente de piezas.',
      rutaPasoId: paso.rutaPasoId,
      rutaPasoOrden: paso.rutaPasoOrden,
      familiaCodigo: paso.familiaCodigo,
      contexto: { fuentePiezasMontaje: fuente },
      sugerencia:
        'Verificá que el paso de montaje tenga un sustrato con medidas y una fuente de piezas válida.',
    };
  }

  private errorNestingLaminadoInvalido(
    paso: PasoCargado,
    jobContext: JobContext,
    material: {
      atributosVarianteJson?: Record<string, unknown> | null;
    },
  ): ErrorMotor {
    const ctx = jobContext as Record<string, unknown>;
    const pliegosImpresos = Number(ctx.pliegos_impresos ?? 0);
    const anchoPliegoMm = Number(ctx.pliego_impresion_ancho_mm ?? 0);
    const altoPliegoMm = Number(ctx.pliego_impresion_alto_mm ?? 0);
    const attrs = material.atributosVarianteJson ?? {};
    const anchoFilmMm = Number(
      attrs.anchoMm ?? attrs.widthMm ?? attrs.ancho ?? 0,
    );
    const maqParams = paso.maquina?.parametrosTecnicosJson ?? {};
    const anchoMaxMaquinaMm = Number(
      maqParams.anchoMaxRolloMm ??
        maqParams.anchoMaxMm ??
        maqParams.anchoUtil ??
        paso.maquina?.anchoUtil ??
        0,
    );

    if (
      Number.isFinite(anchoFilmMm) &&
      anchoFilmMm > 0 &&
      Number.isFinite(anchoMaxMaquinaMm) &&
      anchoMaxMaquinaMm > 0 &&
      anchoFilmMm > anchoMaxMaquinaMm
    ) {
      return {
        codigo: 'film_laminado_no_entra_en_maquina',
        severidad: 'ERROR',
        mensaje: `El film de laminado (${anchoFilmMm}mm) supera el ancho útil de la laminadora (${anchoMaxMaquinaMm}mm).`,
        rutaPasoId: paso.rutaPasoId,
        rutaPasoOrden: paso.rutaPasoOrden,
        familiaCodigo: paso.familiaCodigo,
        contexto: {
          anchoFilmMm,
          anchoMaxMaquinaMm,
          maquinaId: paso.maquina?.id ?? null,
        },
        sugerencia:
          'Elegí un film más angosto o una laminadora que soporte ese ancho.',
      };
    }

    const faltantes: string[] = [];
    if (!Number.isFinite(pliegosImpresos) || pliegosImpresos <= 0) {
      faltantes.push('pliegos impresos');
    }
    if (!Number.isFinite(anchoPliegoMm) || anchoPliegoMm <= 0) {
      faltantes.push('ancho del pliego de impresión');
    }
    if (!Number.isFinite(altoPliegoMm) || altoPliegoMm <= 0) {
      faltantes.push('alto del pliego de impresión');
    }
    if (!Number.isFinite(anchoFilmMm) || anchoFilmMm <= 0) {
      faltantes.push('ancho del film');
    }

    return {
      codigo: 'nesting_laminado_invalido',
      severidad: 'ERROR',
      mensaje: `No se pudo calcular el nesting de laminado en rollo${
        faltantes.length > 0 ? `: falta ${faltantes.join(', ')}.` : '.'
      }`,
      rutaPasoId: paso.rutaPasoId,
      rutaPasoOrden: paso.rutaPasoOrden,
      familiaCodigo: paso.familiaCodigo,
      contexto: {
        pliegosImpresos,
        anchoPliegoMm,
        altoPliegoMm,
        anchoFilmMm,
      },
      sugerencia:
        'Verificá que impresión publique pliegos y medidas, y que el film tenga ancho en sus atributos.',
    };
  }

  private errorNestingPouchInvalido(
    paso: PasoCargado,
    jobContext: JobContext,
    material: {
      atributosVarianteJson?: Record<string, unknown> | null;
    },
  ): ErrorMotor {
    const piezas =
      Array.isArray(jobContext.piezas) && jobContext.piezas.length > 0
        ? jobContext.piezas
        : jobContext.medidaCustomMm
          ? [
              {
                cantidad: Number(jobContext.cantidad ?? 0),
                anchoMm: jobContext.medidaCustomMm.anchoMm,
                altoMm: jobContext.medidaCustomMm.altoMm,
              },
            ]
          : [];
    const pieza = piezas[0] ?? null;
    const attrs = material.atributosVarianteJson ?? {};
    const anchoPouchMm = Number(attrs.anchoMm ?? attrs.ancho ?? 0);
    const altoPouchMm = Number(
      attrs.altoMm ?? attrs.largoMm ?? attrs.alto ?? 0,
    );
    const margenNoUsableMm = Number(attrs.margenNoUsableMm ?? 0);

    return {
      codigo: 'nesting_pouch_invalido',
      severidad: 'ERROR',
      mensaje:
        'La pieza no entra en el pouch seleccionado considerando margen no usable y separación.',
      rutaPasoId: paso.rutaPasoId,
      rutaPasoOrden: paso.rutaPasoOrden,
      familiaCodigo: paso.familiaCodigo,
      contexto: {
        piezaAnchoMm: pieza?.anchoMm ?? null,
        piezaAltoMm: pieza?.altoMm ?? null,
        anchoPouchMm,
        altoPouchMm,
        margenNoUsableMm,
      },
      sugerencia:
        'Elegí un pouch más grande, reducí el margen no usable o ajustá la separación entre piezas.',
    };
  }

  private tienePliegoImpresionAutomatico(paso: PasoCargado): boolean {
    if (estrategiaNestingDeFamilia(paso.familiaCodigo) !== 'pliego_digital') {
      return false;
    }
    const params = this.asRecord(paso.paramsPasoJson);
    const nestingConfig = this.asRecord(params.nestingConfig);
    const pliego = this.asRecord(nestingConfig.pliegoImpresion);
    const modo = textoPrimitivo(pliego.modo ?? pliego.mode).toLowerCase();
    return modo === 'automatico' || modo === 'automatic';
  }

  private errorPliegoImpresionAutomaticoInvalido(
    paso: PasoCargado,
  ): ErrorMotor {
    return {
      codigo: 'pliego_impresion_automatico_sin_candidato_valido',
      severidad: 'ERROR',
      mensaje:
        'Ningún pliego candidato admite las piezas con los márgenes configurados.',
      rutaPasoId: paso.rutaPasoId,
      rutaPasoOrden: paso.rutaPasoOrden,
      familiaCodigo: paso.familiaCodigo,
      contexto: {
        configPasoId: paso.configPasoId,
      },
      sugerencia:
        'Agregá un candidato más grande, activá candidatos válidos o revisá márgenes/separación del paso de impresión.',
    };
  }

  /**
   * Diagnóstico de la imposición de cuadernillo cuando el dispatcher no dio
   * layout, en orden de causa probable: faltan páginas → excede el tope de
   * hojas del caballete → el PAR de páginas no entra en el pliego.
   */
  private errorImposicionCaballete(
    paso: PasoCargado,
    jobContext: JobContext,
    material: MaterialResueltoParaNestingConfig | null,
  ): ErrorMotor {
    const base = {
      severidad: 'ERROR' as const,
      rutaPasoId: paso.rutaPasoId,
      rutaPasoOrden: paso.rutaPasoOrden,
      familiaCodigo: paso.familiaCodigo,
    };
    const imposicion = getImposicionCaballeteConfig(paso);
    const paginas = Number(
      jobContext.paginas ?? imposicion?.paginasDefault ?? 0,
    );
    if (!Number.isFinite(paginas) || paginas <= 0) {
      return {
        ...base,
        codigo: 'imposicion_sin_paginas',
        mensaje:
          'La imposición de cuadernillo necesita las PÁGINAS del documento y no llegaron.',
        contexto: { configPasoId: paso.configPasoId },
        sugerencia:
          'Cargá la cantidad de páginas al cotizar (o un default de páginas en el paso de impresión).',
      };
    }

    const hojas = Math.max(4, Math.ceil(paginas / 4) * 4) / 4;
    const seleccion = imposicion?.hojas ?? { modo: 'todas' as const };
    // Un paso que imprime el interior de un documento de una sola hoja no
    // tiene nada que hacer: es un error de configuración, no de cotización.
    if (hojas === 1 && seleccion.modo === 'interior') {
      return {
        ...base,
        codigo: 'imposicion_paso_sin_hojas',
        mensaje:
          `Este paso imprime el interior, pero un documento de ${paginas} ` +
          'páginas tiene una sola hoja (que es la tapa).',
        contexto: { paginas, hojas, seleccion },
        sugerencia:
          'Sacá el paso de interior de la ruta, o subí las páginas del documento.',
      };
    }
    const maxHojas = imposicion?.maxHojas ?? MAX_HOJAS_CABALLETE_DEFAULT;
    if (hojas > maxHojas) {
      return {
        ...base,
        codigo: 'caballete_excede_hojas',
        mensaje:
          `${paginas} páginas son ${hojas} hojas anidadas y el caballete admite ` +
          `hasta ${maxHojas}: no se puede abrochar al lomo.`,
        contexto: { paginas, hojas, maxHojas },
        sugerencia:
          'Usá encuadernación anillada para este espesor, o subí el tope de hojas del paso si tu abrochadora lo banca.',
      };
    }

    const ctx = this.getJobContextParaNesting(paso, jobContext);
    const config = resolveNestingConfig(paso, ctx, material);
    const pagina = ctx.medidaCustomMm ?? ctx.piezas?.[0] ?? null;
    const parAnchoMm = Math.round(Number(pagina?.anchoMm ?? 0) * 2);
    const parAltoMm = Math.round(Number(pagina?.altoMm ?? 0));
    return {
      ...base,
      codigo: 'par_no_entra_en_pliego_imposicion',
      mensaje:
        `El par de páginas (${parAnchoMm}×${parAltoMm}mm, dos páginas enfrentadas) ` +
        `no entra en el pliego de impresión de ${Math.round(config.sheetWidthMm ?? 0)}×` +
        `${Math.round(config.sheetHeightMm ?? 0)}mm con sus márgenes.`,
      contexto: {
        parAnchoMm,
        parAltoMm,
        pliegoAnchoMm: config.sheetWidthMm ?? null,
        pliegoAltoMm: config.sheetHeightMm ?? null,
      },
      sugerencia:
        'Configurá un pliego más grande en el paso de impresión, o achicá la medida de página del producto.',
    };
  }

  /** Pliego de impresión FIJO con medidas de pliego Y de pieza: si con eso el
   *  dispatcher no dio layout, la pieza no entra — hay que cortar con
   *  diagnóstico en el paso de impresión, no dejar el fallback silencioso.
   *  Sin medidas (material sin resolver, ruta legacy sin pliego) NO corta. */
  private hojaTienePliegoResoluble(
    paso: PasoCargado,
    jobContext: JobContext,
    material: MaterialResueltoParaNestingConfig | null,
  ): boolean {
    if (estrategiaNestingDeFamilia(paso.familiaCodigo) !== 'pliego_digital') {
      return false;
    }
    const ctx = this.getJobContextParaNesting(paso, jobContext);
    const config = resolveNestingConfig(paso, ctx, material);
    if ((config.sheetWidthMm ?? 0) <= 0 || (config.sheetHeightMm ?? 0) <= 0) {
      return false;
    }
    const pieza = this.medidaPiezaParaHoja(paso, ctx);
    return pieza.anchoMm > 0 && pieza.altoMm > 0;
  }

  /** Medida de la pieza que la impresión por hoja intenta imponer (misma
   *  precedencia que runGrid2DSingle: medida custom → piezas → params). Para
   *  el diagnóstico, con varias piezas se toma la de lado mayor. */
  private medidaPiezaParaHoja(
    paso: PasoCargado,
    ctx: JobContext,
  ): { anchoMm: number; altoMm: number } {
    if (ctx.medidaCustomMm) {
      return {
        anchoMm: Number(ctx.medidaCustomMm.anchoMm ?? 0),
        altoMm: Number(ctx.medidaCustomMm.altoMm ?? 0),
      };
    }
    const piezas = ctx.piezas ?? [];
    if (piezas.length > 0) {
      const mayor = [...piezas].sort(
        (a, b) => Math.max(b.anchoMm, b.altoMm) - Math.max(a.anchoMm, a.altoMm),
      )[0];
      return { anchoMm: mayor.anchoMm, altoMm: mayor.altoMm };
    }
    const params = this.asRecord(paso.paramsPasoJson);
    return {
      anchoMm: Number(params.piezaAnchoMm ?? 0),
      altoMm: Number(params.piezaAltoMm ?? 0),
    };
  }

  private errorPiezaNoEntraEnPliegoImpresion(
    paso: PasoCargado,
    jobContext: JobContext,
    material: MaterialResueltoParaNestingConfig | null,
  ): ErrorMotor {
    const ctx = this.getJobContextParaNesting(paso, jobContext);
    const config = resolveNestingConfig(paso, ctx, material);
    const pieza = this.medidaPiezaParaHoja(paso, ctx);
    const pliegoAnchoMm = Math.round(config.sheetWidthMm ?? 0);
    const pliegoAltoMm = Math.round(config.sheetHeightMm ?? 0);
    const utilAnchoMm = Math.max(
      0,
      Math.round(
        pliegoAnchoMm - config.margins.leftMm - config.margins.rightMm,
      ),
    );
    const utilAltoMm = Math.max(
      0,
      Math.round(pliegoAltoMm - config.margins.topMm - config.margins.bottomMm),
    );
    return {
      codigo: 'pieza_no_entra_en_pliego_impresion',
      severidad: 'ERROR',
      mensaje:
        `La pieza de ${Math.round(pieza.anchoMm)}×${Math.round(pieza.altoMm)}mm no entra en el ` +
        `pliego de impresión de ${pliegoAnchoMm}×${pliegoAltoMm}mm ` +
        `(área útil ${utilAnchoMm}×${utilAltoMm}mm con los márgenes` +
        `${config.allowRotation ? '' : ', sin rotación'}).`,
      rutaPasoId: paso.rutaPasoId,
      rutaPasoOrden: paso.rutaPasoOrden,
      familiaCodigo: paso.familiaCodigo,
      contexto: {
        piezaAnchoMm: pieza.anchoMm,
        piezaAltoMm: pieza.altoMm,
        pliegoAnchoMm,
        pliegoAltoMm,
        utilAnchoMm,
        utilAltoMm,
        allowRotation: config.allowRotation,
      },
      sugerencia:
        'Configurá un pliego de impresión más grande en el paso (ej. SRA3), o achicá la medida de la pieza.',
    };
  }

  /** D.5 — Calcula materiales consumidos; los heredados aportan contexto sin duplicar costo. */
  private async calcularMateriales(
    tenantId: string,
    paso: PasoCargado,
    jobContext: JobContext,
    nestingDispatch: NestingDispatchResult | null = null,
    errores: ErrorMotor[] = [],
    materialPreliminar: {
      id: string;
      atributosVarianteJson?: Record<string, unknown> | null;
    } | null = null,
  ): Promise<MaterialEjecutado[]> {
    const ejecutados: MaterialEjecutado[] = [];
    const familia = resolverFamilia(paso.familiaCodigo);
    const automaticSlotCodes = new Set(
      (familia?.slotsRequeridos ?? [])
        .filter((slot) => slot.tipo === 'CONSUMIBLE_MAQUINA')
        .map((slot) => slot.codigo),
    );
    // Slots OPCIONALES (requerido:false en la familia): si el comercial no eligió
    // material, el slot simplemente no consume — NO es un error. Ej.: la
    // tapa/contratapa del anillado (que el Wire-O no lleva).
    const slotsOpcionales = new Set(
      (familia?.slotsRequeridos ?? [])
        .filter((slot) => slot.requerido === false)
        .map((slot) => slot.codigo),
    );

    for (const slot of paso.slots) {
      if (automaticSlotCodes.has(slot.slotCodigo)) {
        continue;
      }
      const materialSlot = await this.resolverMaterialSlot(
        tenantId,
        slot,
        jobContext,
        paso,
      );
      if (!materialSlot) {
        if (!slotsOpcionales.has(slot.slotCodigo)) {
          errores.push(this.errorMaterialRequerido(slot, paso, jobContext));
        }
        continue;
      }
      // El material heredado ya fue consumido y costeado por su paso de
      // origen. Acá sólo aporta identidad, formato y atributos operativos.
      if (slot.modoSeleccion === 'HEREDA_DE_PASO') {
        continue;
      }
      // Origen de costo 'por_candidato': si el pliego automático eligió un
      // candidato con MP propia, el sustrato se costea con ESA variante
      // (precio real) y no con la MP fija del slot. La variante viaja en el
      // dispatch del propio paso o, en rutas con pre_prensa (HEREDAR), por
      // el output canónico `pliego_impresion_mp_variante_id`.
      const materialResuelto = await this.resolverMateriaPrimaDeCandidato(
        tenantId,
        slot,
        materialSlot,
        nestingDispatch,
        jobContext,
      );

      // Sin acomodo, la cantidad directa cuenta piezas terminadas, no m² ni
      // placas compradas. Los sustratos planos se consumen por su geometría;
      // las reglas explícitas (base × factor) y el nesting conservan su base.
      const sustratoPorAreaSinNesting =
        !nestingDispatch &&
        (paso.mecanismoCantidad ?? 'DIRECT_FROM_JOBCONTEXT') ===
          'DIRECT_FROM_JOBCONTEXT' &&
        slot.formula === 'por_unidad_productiva' &&
        !slot.cantidadBase &&
        Boolean(familia?.nestingConfig) &&
        familia?.slotsRequeridos.some(
          (declaracion) =>
            declaracion.codigo === slot.slotCodigo &&
            declaracion.tipo === 'SUSTRATO' &&
            !declaracion.magnitudDerivada &&
            declaracion.cantidadFija === undefined,
        );
      const formulaConsumo = sustratoPorAreaSinNesting ? 'por_m2' : slot.formula;

      // Cantidad: depende de la fórmula. Si hay nesting, ajustamos a la
      // cantidad real con desperdicio.
      let cantidad = 0;
      const cantidadPrimitiva = this.cantidadSlotDerivada(
        paso,
        slot,
        jobContext,
        materialResuelto,
      );
      const cantidadPorBase = this.resolverCantidadSlotPorBase(
        slot,
        paso,
        jobContext,
        nestingDispatch,
        materialResuelto,
      );
      if (cantidadPrimitiva !== null) {
        cantidad = cantidadPrimitiva;
      } else if (cantidadPorBase !== null) {
        cantidad = cantidadPorBase;
      } else if (formulaConsumo === 'por_unidad_productiva') {
        // G-M9 fix (validación end-to-end 2026-04-25): la cantidad de
        // material por_unidad_productiva debe respetar el mecanismo del paso:
        //   - CALCULADO_POR_PASO con nesting → cantidadCalculada (pliegos).
        //   - HEREDAR_DEL_OUTPUT_CANONICO → output del paso anterior
        //     (ej. impresion_por_hoja hereda pliegos_calculados de pre_prensa).
        //   - DIRECT_FROM_JOBCONTEXT / CONVERSION → vía resolverCantidad.
        // Antes leía siempre `jobContext.cantidad` cuando no había nesting,
        // lo que causaba que tarjetas consumiera 1000 pliegos en vez de 18.
        const materialParaCantidad =
          paso.mecanismoCantidad === 'CONVERSION'
            ? (materialPreliminar ?? materialResuelto)
            : materialResuelto;
        cantidad = this.resolverCantidad(
          paso,
          jobContext,
          nestingDispatch,
          materialParaCantidad,
        );
        // El nesting de rollo entrega metros lineales, no la unidad de uso
        // del material. Convertir antes de aplicar merma y precio evita
        // costear 1 m lineal como 1 m² (o como un rollo completo).
        if (
          paso.mecanismoCantidad === 'CALCULADO_POR_PASO' &&
          slot === paso.slots[0] &&
          nestingDispatch?.unidad === 'm_lineales'
        ) {
          cantidad = this.convertirCantidadRolloAUnidadMaterial(
            cantidad,
            nestingDispatch,
            materialResuelto,
          );
        }
        cantidad = this.ajustarCantidadSustratoComprado(
          paso,
          slot.slotCodigo,
          cantidad,
          jobContext,
          nestingDispatch,
          materialResuelto,
        );
      } else if (formulaConsumo === 'por_pieza') {
        cantidad = Number(jobContext.cantidad ?? 0);
      } else if (formulaConsumo === 'fijo') {
        cantidad = 1;
      } else if (formulaConsumo === 'por_m2') {
        const areaPersonalizacion = this.areaPersonalizacionM2(
          paso,
          jobContext,
        );
        if (areaPersonalizacion !== null) {
          // El slot decora una personalización: su área es la de la estampa/film.
          cantidad = areaPersonalizacion;
        } else {
          const areaPliegoImpresion = this.calcularM2DesdePliegoImpresion(
            paso,
            jobContext,
            nestingDispatch,
          );
          if (areaPliegoImpresion > 0) {
            cantidad = areaPliegoImpresion;
          } else if (nestingDispatch?.substrates?.length) {
            // Cobra por m² consumidos del sustrato, incluyendo desperdicio:
            // rollo = largo consumido × ancho; placa/pliego = placas × ancho × alto.
            cantidad = nestingDispatch.substrates.reduce((acc, sub) => {
              if (sub.kind === 'roll') {
                return acc + (sub.lengthMm * sub.widthMm) / 1_000_000;
              }
              return acc + (sub.count * sub.widthMm * sub.heightMm) / 1_000_000;
            }, 0);
          } else {
            cantidad = this.calcularM2DesdePiezas(jobContext);
          }
        }
      } else if (formulaConsumo === 'por_metro_lineal') {
        if (
          (nestingDispatch?.algorithm === 'shelf-rollo' ||
            nestingDispatch?.algorithm === 'maxrects-rollo' ||
            nestingDispatch?.algorithm === 'secuencial-rollo') &&
          nestingDispatch.consumedLengthMm
        ) {
          cantidad = nestingDispatch.consumedLengthMm / 1000;
        } else {
          const metrosPliegoImpresion =
            this.calcularMetrosLinealesDesdePliegoImpresion(
              paso,
              jobContext,
              nestingDispatch,
            );
          if (metrosPliegoImpresion > 0) {
            cantidad = metrosPliegoImpresion;
          } else {
            cantidad = this.calcularMetrosLinealesDesdePiezas(jobContext);
          }
        }
      }

      if (sustratoPorAreaSinNesting && !(cantidad > 0)) {
        errores.push({
          codigo: 'medidas_material_requeridas',
          severidad: 'ERROR',
          rutaPasoId: paso.rutaPasoId,
          rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          mensaje: `Faltan medidas válidas para calcular el consumo de ${materialResuelto.sku}.`,
          sugerencia: 'Completá el ancho, alto y cantidad de las piezas a fabricar.',
        });
        continue;
      }

      const ignoraCaras = this.ignoraCarasEnMaterial(paso, slot.slotCodigo);
      const aplicaMultiCaras = slot.aplicaMultiCaras && !ignoraCaras;

      // F.2.6 — multi-caras (legacy flag)
      if (aplicaMultiCaras) {
        const carasSlot = this.carasEfectivasPaso(paso, jobContext);
        if (carasSlot > 1) cantidad *= carasSlot;
      }
      // F.2.6 — multiplicadores activos
      if (
        paso.multiplicadoresActivos &&
        paso.multiplicadoresActivos.length > 0
      ) {
        for (const codigoMult of paso.multiplicadoresActivos) {
          // `caras` se maneja aparte (aplicaMultiCaras por slot). `hojasPorLibro`
          // es un multiplicador de TIEMPO (la anilladora perfora hoja por hoja),
          // NO de material: el anillo se consume 1 por LIBRO, no por hoja. Sin
          // esta excepción el anillo se sobre-consumiría ×hojasPorLibro.
          if (codigoMult === 'caras' || codigoMult === 'hojasPorLibro') {
            continue;
          }
          const valor = (jobContext as Record<string, unknown>)[codigoMult];
          if (typeof valor === 'number' && valor > 0) {
            cantidad *= valor;
          }
        }
      }

      // Fase 3 — pérdida adicional explícita del taller. El nesting y los
      // derivadores ya incluyen su propio desperdicio; este porcentaje se
      // aplica una sola vez, después de caras y multiplicadores.
      let cantidadTrabajoAntesDeMerma = cantidad;
      cantidad = aplicarMermaAdicional(cantidad, slot.mermaAdicionalPct);
      const porcentajeMermaAdicional = Number(slot.mermaAdicionalPct ?? 0);
      let cantidadMermaAdicional = Math.max(
        0,
        cantidad - cantidadTrabajoAntesDeMerma,
      );

      const hojaImpresion = nestingDispatch?.substrates.find(
        (s) => s.kind === 'sheet',
      );
      const papelDerivado =
        paso.conservaSobrantePapel &&
        slot.slotCodigo === 'sustrato_principal' &&
        formulaConsumo === 'por_unidad_productiva' &&
        cantidadPrimitiva === null &&
        cantidadPorBase === null
          ? planPapelDerivado(
              cantidad,
              materialResuelto.atributosVarianteJson,
              Number(
                hojaImpresion?.widthMm ?? jobContext.pliego_impresion_ancho_mm,
              ),
              Number(
                hojaImpresion?.heightMm ?? jobContext.pliego_impresion_alto_mm,
              ),
            )
          : undefined;
      if (
        papelDerivado &&
        (normalizarUnidad(materialResuelto.contextoUnidades?.unidadStock) !==
          'HOJA' ||
          normalizarUnidad(materialResuelto.unidadStock) !== 'HOJA')
      ) {
        errores.push({
          codigo: 'papel_derivado_unidad_invalida',
          severidad: 'ERROR',
          mensaje:
            'El papel para corte necesita stock y uso expresados en hojas. Revisá las unidades del material.',
        });
        continue;
      }
      if (papelDerivado) {
        cantidad = papelDerivado.hojasNecesarias / papelDerivado.rendimiento;
        cantidadMermaAdicional = Math.max(
          0,
          cantidad - cantidadTrabajoAntesDeMerma,
        );
      }
      const hojasCortadas =
        paso.conservaSobrantePapel &&
        slot.slotCodigo === 'sustrato_principal' &&
        formulaConsumo === 'por_unidad_productiva' &&
        cantidadPrimitiva === null &&
        cantidadPorBase === null
          ? cantidadPapelCortado(
              cantidad,
              materialResuelto.atributosVarianteJson,
            )
          : undefined;
      if (hojasCortadas !== undefined) {
        cantidad = hojasCortadas;
        cantidadMermaAdicional = Math.max(
          0,
          cantidad - cantidadTrabajoAntesDeMerma,
        );
      }

      const unidadConsumo = unidadEfectivaDeFormula(
        formulaConsumo,
        materialResuelto.unidadStock,
      );
      const precioReferencia = Number(materialResuelto.precioReferencia);
      if (!Number.isFinite(precioReferencia) || precioReferencia <= 0) {
        errores.push({
          codigo: 'material_sin_precio_valido',
          severidad: 'ERROR',
          rutaPasoId: paso.rutaPasoId,
          rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          mensaje: `El material ${materialResuelto.sku} necesita un precio válido y su unidad confirmada en la ficha de materiales.`,
          contexto: {
            materialVarianteId: materialResuelto.id,
            slotCodigo: slot.slotCodigo,
          },
          sugerencia:
            'Activar la variante y completar un precio de referencia mayor a cero.',
        });
        continue;
      }
      let precioUnitario = precioMaterialPorUnidadDeConsumo(
        precioReferencia,
        materialResuelto.unidadStock,
        unidadConsumo,
        materialResuelto.atributosVarianteJson,
        materialResuelto.materiaPrimaTemplateId,
        materialResuelto.contextoUnidades,
      );
      if (
        !Number.isFinite(cantidad) ||
        cantidad < 0 ||
        !Number.isFinite(precioUnitario) ||
        precioUnitario <= 0
      ) {
        errores.push({
          codigo: 'costeo_material_invalido',
          severidad: 'ERROR',
          rutaPasoId: paso.rutaPasoId,
          rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          mensaje: `No se pudo calcular de forma segura el material ${materialResuelto.sku}.`,
          contexto: {
            materialVarianteId: materialResuelto.id,
            slotCodigo: slot.slotCodigo,
            cantidad,
            precioUnitario,
          },
          sugerencia:
            'Revisar la fórmula del slot, las medidas y la unidad de stock del material.',
        });
        continue;
      }
      const conservarReglaExplicitaCorte =
        debeEjecutarNestingRectangularCorte(paso, jobContext) &&
        (Boolean(slot.cantidadBase) ||
          !['por_unidad_productiva', 'por_m2'].includes(formulaConsumo));
      const costeoNesting =
        papelDerivado || hojasCortadas !== undefined || conservarReglaExplicitaCorte
          ? null
          : this.calcularCosteoNestingMaterial(
              resolverEstrategiaCosteoPaso(paso, jobContext),
              precioReferencia,
              jobContext,
              nestingDispatch,
              paso,
              materialResuelto.unidadStock,
              materialResuelto.contextoUnidades,
            );
      let costoTotal: number;
      if (costeoNesting && precioUnitario > 0) {
        // El precio de catálogo está expresado en la unidad de stock. El
        // nesting recibe precio por placa; la línea debe usar esa misma base
        // (o precio/m² para área exacta) antes de derivar el consumo.
        precioUnitario = costeoNesting.precioUnidadLinea;
        // 'simple' consume unidades ENTERAS: la cantidad es el conteo exacto
        // (dividir el costo redondeado metía 250.0000008 hojas en la línea).
        cantidadTrabajoAntesDeMerma =
          costeoNesting.strategy === 'simple'
            ? costeoNesting.breakdown.fullUnits
            : costeoNesting.strategy === 'm2-exact' && nestingDispatch &&
                debeEjecutarNestingRectangularCorte(paso, jobContext)
              // El redondeo monetario no debe modificar la superficie física.
              ? nestingDispatch.metricasRaw.areaUtilMm2 / 1_000_000
              : costeoNesting.totalCost / precioUnitario;
        const desgloseNestingConMerma = desglosarMermaOperativa(
          cantidadTrabajoAntesDeMerma,
          porcentajeMermaAdicional,
        );
        cantidadMermaAdicional = desgloseNestingConMerma.cantidadMerma;
        cantidad = desgloseNestingConMerma.cantidadTotal;
        // El nesting explica el costo geométrico del trabajo bueno. La merma
        // operativa representa corridas adicionales del mismo patrón y se
        // agrega después, sin fingir que el acomodo dejó más espacio vacío.
        costoTotal =
          costeoNesting.totalCost *
          (1 + desgloseNestingConMerma.porcentaje / 100);
      } else {
        costoTotal = cantidad * precioUnitario;
      }

      // Cuando el costeo del nesting contó unidades ENTERAS del sustrato
      // (materia prima completa / por tramos / largo utilizado), `cantidad`
      // quedó expresada en hojas/placas — etiquetarla con la unidad de stock
      // mentía: "1 m²" para una hoja de 2,98 m². La unidad honesta sale de la
      // presentación de la variante (hoja) o de la unidad del nesting. La
      // estrategia m2-exact deja siempre cantidad y precio en m², incluso
      // cuando el catálogo tiene el precio por hoja.
      const presentacionVariante =
        materialResuelto.atributosVarianteJson &&
        typeof materialResuelto.atributosVarianteJson.presentacion === 'string'
          ? materialResuelto.atributosVarianteJson.presentacion
              .trim()
              .toLowerCase()
          : '';
      const usaPlacas = [
        unidadConsumo,
        materialResuelto.contextoUnidades?.unidadStock,
        materialResuelto.contextoUnidades?.unidadCompra,
        materialResuelto.contextoUnidades?.unidadPrecio,
      ].some((unit) => normalizarUnidad(unit) === 'PLACA');
      const presentacionSustrato =
        usaPlacas && ['', 'hoja', 'pliego', 'placa'].includes(presentacionVariante)
          ? 'placa'
          : presentacionVariante;
      const unidadLinea = costeoNesting
        ? costeoNesting.strategy === 'm2-exact'
          ? 'm2'
          : presentacionSustrato ||
            (nestingDispatch?.unidad === 'pliegos' ? 'pliego' : unidadConsumo)
        : unidadConsumo;
      const opcionesNestingRollo = await this.resolverOpcionesNestingRollo({
        tenantId,
        paso,
        slot,
        jobContext,
        nestingDispatch,
        unidadConsumo,
      });

      ejecutados.push({
        slotCodigo: slot.slotCodigo,
        slotNombre: slot.slotNombre ?? null,
        slotRol: slot.slotRol ?? null,
        materialVarianteId: materialResuelto.id,
        materialNombre: materialResuelto.sku,
        contextoUnidadesSnapshot: materialResuelto.contextoUnidades,
        materialSku: materialResuelto.sku,
        materialDisplayName: this.getMaterialDisplayName(materialResuelto),
        materiaPrimaNombre: materialResuelto.materiaPrimaNombre ?? null,
        materiaPrimaId: materialResuelto.materiaPrimaId ?? null,
        materiaPrimaTemplateId: materialResuelto.materiaPrimaTemplateId ?? null,
        materiaPrimaTipoTecnico:
          materialResuelto.materiaPrimaTipoTecnico ?? null,
        atributosVarianteJson: materialResuelto.atributosVarianteJson ?? null,
        opcionesNestingRollo,
        papelDerivado,
        tipoLineaCosto: 'MATERIAL',
        cantidad,
        // G-M9: la unidad efectiva depende de la fórmula del slot. Para
        // fórmulas con dimensión implícita (`por_m2`, `por_metro_lineal`)
        // usamos esa unidad. Para `fijo`, `por_pieza`, `por_unidad_productiva`
        // heredamos la unidad de stock de la materia prima (PLIEGO, ROLLO,
        // METRO_LINEAL, UNIDAD, etc.) en minúsculas. Con costeo de nesting
        // por unidades enteras, la unidad es la del sustrato (hoja/pliego).
        unidad: unidadLinea,
        precioUnitario,
        costoTotal,
        mermaAdicional:
          Number.isFinite(porcentajeMermaAdicional) &&
          porcentajeMermaAdicional > 0 &&
          cantidadMermaAdicional > 0
            ? {
                porcentaje: porcentajeMermaAdicional,
                cantidadTrabajo: Number(cantidadTrabajoAntesDeMerma.toFixed(8)),
                cantidadMerma: Number(cantidadMermaAdicional.toFixed(8)),
              }
            : undefined,
        estrategiaCosto:
          costeoNesting?.strategy ??
          (sustratoPorAreaSinNesting
            ? 'm2-exact'
            : resolverEstrategiaCosteoPaso(paso, jobContext)),
        detalleCosteoNesting: costeoNesting
          ? {
              strategy: costeoNesting.strategy,
              totalCost: costeoNesting.totalCost,
              unitPrice: costeoNesting.breakdown.unitPrice,
              pricePerM2: costeoNesting.breakdown.pricePerM2,
              fullUnits: costeoNesting.breakdown.fullUnits,
              fullUnitsCost: costeoNesting.breakdown.fullUnitsCost,
              lastUnit: costeoNesting.breakdown.lastUnit,
              units: costeoNesting.breakdown.units,
            }
          : undefined,
        modoSeleccion: slot.modoSeleccion as
          | 'HARDCODED'
          | 'COMERCIAL_ELIGE'
          | 'MOTOR_ELIGE_AUTO',
      });
    }

    ejecutados.push(
      ...(this.esModoSinImpresion(paso, jobContext)
        ? []
        : this.calcularConsumiblesMaquina(
            paso,
            jobContext,
            nestingDispatch,
            errores,
            materialPreliminar,
          )),
    );

    ejecutados.push(
      ...(this.esModoSinImpresion(paso, jobContext)
        ? []
        : this.calcularDesgasteMaquina(
            paso,
            jobContext,
            nestingDispatch,
            materialPreliminar,
          )),
    );

    return ejecutados;
  }

  /**
   * Origen de costo 'por_candidato' — si el pliego automático eligió un
   * candidato con MP propia, devuelve ESA variante para costear el sustrato
   * principal. Si no aplica (modo derivado, otro slot, o la variante no se
   * puede cargar), devuelve el material del slot sin tocar.
   */
  private async resolverMateriaPrimaDeCandidato<T extends { id: string }>(
    tenantId: string,
    slot: PasoCargado['slots'][number],
    materialSlot: T,
    nestingDispatch: NestingDispatchResult | null,
    jobContext: JobContext,
  ): Promise<
    | T
    | NonNullable<
        Awaited<ReturnType<MotorUniversalService['cargarVariantePorId']>>
      >
  > {
    if (slot.slotCodigo !== 'sustrato_principal') return materialSlot;
    const ctx = jobContext as Record<string, unknown>;
    const varianteId =
      nestingDispatch?.pliegoImpresionSeleccionado?.materiaPrima?.varianteId ??
      (typeof ctx.pliego_impresion_mp_variante_id === 'string'
        ? ctx.pliego_impresion_mp_variante_id
        : null);
    if (!varianteId || varianteId === materialSlot.id) return materialSlot;
    const variante = await this.cargarVariantePorId(tenantId, varianteId);
    return variante ?? materialSlot;
  }

  private ignoraCarasEnMaterial(
    paso: PasoCargado,
    slotCodigo: string,
  ): boolean {
    // [Etapa A] Lo declara el slot de la familia (ignoraMultiplicadorCaras).
    return slotIgnoraMultiplicadorCaras(paso.familiaCodigo, slotCodigo);
  }

  /**
   * Factor de caras que debe procesar el paso de impresión cuando el sustrato
   * se duplica por doble faz. Doble faz = se imprime cara y contracara como
   * piezas separadas, así que el paso procesa `cantidad × caras` piezas.
   *
   * Devuelve 1 salvo que el slot del sustrato (slot 0, el que se nestea) tenga
   * `aplicaMultiCaras` activo y `jobContext.caras > 1` — misma condición que el
   * costeo de material usa para su ×caras (F.2.6).
   */
  private carasProcesadasPaso(
    paso: PasoCargado,
    jobContext: JobContext,
  ): number {
    const caras = this.carasEfectivasPaso(paso, jobContext);
    if (caras <= 1) return 1;
    const slot = paso.slots?.[0];
    if (!slot) return 1;
    const aplica =
      slot.aplicaMultiCaras &&
      !this.ignoraCarasEnMaterial(paso, slot.slotCodigo);
    return aplica ? caras : 1;
  }

  /**
   * Caras que procesa ESTE paso: el override por paso del comercial
   * (`caras_<configPasoId>`, UI avanzada "caras por paso") gana sobre la
   * elección global (`jobContext.caras`). Permite, por ej., un talonario
   * con el original doble faz y el duplicado simple.
   */
  private carasEfectivasPaso(
    paso: PasoCargado,
    jobContext: JobContext,
  ): number {
    const ctx = jobContext as Record<string, unknown>;
    const override = Number(
      ctx[`caras_${paso.configPasoId}`] ?? ctx[`caras_${paso.rutaPasoId}`] ?? 0,
    );
    if (override === 1 || override === 2) return override;
    return typeof jobContext.caras === 'number' && jobContext.caras > 0
      ? jobContext.caras
      : 1;
  }

  /**
   * Devuelve un JobContext "del paso" con las cantidades de TRABAJO duplicadas
   * por `caras` (piezas, cantidad, área y perímetro totales) y `caras` puesto en
   * 1. Así todo lo que depende de las piezas impresas —nesting (incl. elección
   * de rollo), material y tiempo— trabaja sobre las piezas reales (ej. 20 en vez
   * de 10), y los multiplicadores escalares de caras (material F.2.6, tiempo,
   * tinta = área × caras) quedan neutralizados (×1) para no contar doble.
   *
   * NO se usa para el precio comercial (que sigue con la cantidad original,
   * fuera de `ejecutarPaso`): solo afecta el costo/tiempo internos del paso.
   */
  private duplicarJobContextPorCaras(
    jobContext: JobContext,
    caras: number,
  ): JobContext {
    if (caras <= 1) return jobContext;
    const jc = jobContext as Record<string, unknown>;
    const dup: Record<string, unknown> = {
      ...jc,
      caras: 1,
      // Marca interna: el contexto quedó duplicado por caras. El costeo
      // 'simple' del nesting la usa para NO contar hojas físicas de más
      // (500 pasadas doble faz = 250 hojas; esa conversión vive en el
      // camino de fórmula + gancho compraSustrato).
      [KEY_CARAS_DUPLICADAS]: caras,
    };
    // Neutralizar también los overrides por paso (`caras_<configPasoId>`):
    // las cantidades ya quedaron duplicadas, un override en 2 contaría doble.
    for (const key of Object.keys(dup)) {
      if (key.startsWith('caras_')) dup[key] = 1;
    }
    if (typeof jc.cantidad === 'number') dup.cantidad = jc.cantidad * caras;
    for (const campo of ['piezas', 'piezasVisibles'] as const) {
      if (!Array.isArray(jc[campo])) continue;
      dup[campo] = (jc[campo] as Array<Record<string, unknown>>).map((p) => ({
        ...p,
        cantidad:
          typeof p.cantidad === 'number' ? p.cantidad * caras : p.cantidad,
      }));
    }
    for (const campo of ['piezaAreaTotalM2', 'piezaPerimetroTotalM'] as const) {
      if (typeof jc[campo] === 'number') {
        dup[campo] = jc[campo] * caras;
      }
    }
    return dup as JobContext;
  }

  private convertirCantidadRolloAUnidadMaterial(
    metrosLineales: number,
    nesting: NestingDispatchResult,
    material: {
      unidadStock?: string | null;
      contextoUnidades?: MaterialUnitContext;
      materiaPrimaTemplateId?: string | null;
      atributosVarianteJson?: Record<string, unknown> | null;
    },
  ): number {
    const rollo = nesting.substrates[0];
    if (rollo?.kind !== 'roll') return Number.NaN;
    const unidad = normalizarUnidad(material.unidadStock) ?? '';
    const conversion = materialUnitConversion(
      {
        ...material.contextoUnidades,
        unidadStock: unidad,
        unidadCompra: unidad,
        templateId:
          material.materiaPrimaTemplateId ?? 'sustrato_rollo_flexible_v1',
        atributos: {
          ...material.atributosVarianteJson,
          // El ancho físico del acomodo incluye los bordes desperdiciados.
          // No usar el ancho imprimible ni el área comercial de las piezas.
          ancho: undefined,
          anchoMm: rollo.widthMm,
        },
      },
      'METRO_LINEAL',
      unidad,
    );
    // La validación de costeo rechaza la línea si falta la equivalencia;
    // nunca interpretar silenciosamente metros como rollos o unidades.
    return conversion.ok ? metrosLineales * conversion.factor : Number.NaN;
  }

  /** Despacha el gancho `compraSustrato` declarado; sin declaración la
   *  cantidad de consumo ES la de compra. [P2: era la conversión
   *  pliegos→hojas propia de impresión por hoja] */
  private ajustarCantidadSustratoComprado(
    paso: PasoCargado,
    slotCodigo: string,
    cantidadPliegosImpresion: number,
    jobContext: JobContext,
    nestingDispatch: NestingDispatchResult | null,
    materialResuelto: {
      unidadStock?: string | null;
      contextoUnidades?: MaterialUnitContext;
      atributosVarianteJson?: Record<string, unknown> | null;
    },
  ): number {
    const codigo = primitivasDeFamilia(paso.familiaCodigo)?.compraSustrato;
    const primitiva = codigo ? REGISTRO_COMPRA_SUSTRATO[codigo] : undefined;
    if (!primitiva) return cantidadPliegosImpresion;
    return primitiva(
      cantidadPliegosImpresion,
      slotCodigo,
      paso,
      jobContext,
      nestingDispatch,
      materialResuelto,
    );
  }

  private calcularM2DesdePliegoImpresion(
    paso: PasoCargado,
    jobContext: JobContext,
    nestingDispatch: NestingDispatchResult | null,
  ): number {
    const pliego = this.resolverPliegoImpresionParaTerminacion(
      paso,
      jobContext,
      nestingDispatch,
    );
    if (!pliego) return 0;
    return (pliego.cantidad * pliego.anchoMm * pliego.altoMm) / 1_000_000;
  }

  private calcularMetrosLinealesDesdePliegoImpresion(
    paso: PasoCargado,
    jobContext: JobContext,
    nestingDispatch: NestingDispatchResult | null,
  ): number {
    const pliego = this.resolverPliegoImpresionParaTerminacion(
      paso,
      jobContext,
      nestingDispatch,
    );
    if (!pliego) return 0;
    return (pliego.cantidad * pliego.altoMm) / 1000;
  }

  private resolverPliegoImpresionParaTerminacion(
    paso: PasoCargado,
    jobContext: JobContext,
    nestingDispatch: NestingDispatchResult | null,
  ): { cantidad: number; anchoMm: number; altoMm: number } | null {
    const sheet = nestingDispatch?.substrates.find(
      (sub) => sub.kind === 'sheet',
    );
    const anchoDesdeNesting = sheet?.kind === 'sheet' ? sheet.widthMm : 0;
    const altoDesdeNesting = sheet?.kind === 'sheet' ? sheet.heightMm : 0;
    const ctx = jobContext as Record<string, unknown>;
    const anchoMm = Number(ctx.pliego_impresion_ancho_mm ?? anchoDesdeNesting);
    const altoMm = Number(ctx.pliego_impresion_alto_mm ?? altoDesdeNesting);
    if (
      !Number.isFinite(anchoMm) ||
      anchoMm <= 0 ||
      !Number.isFinite(altoMm) ||
      altoMm <= 0
    ) {
      return null;
    }

    const cantidad = this.resolverCantidad(paso, jobContext, nestingDispatch);
    if (!Number.isFinite(cantidad) || cantidad <= 0) return null;
    return { cantidad, anchoMm, altoMm };
  }

  private calcularCosteoNestingMaterial(
    estrategiaCosto: string,
    precioReferencia: number,
    jobContext: JobContext,
    nestingDispatch: NestingDispatchResult | null,
    paso: PasoCargado,
    unidadPrecio: string | null | undefined,
    contextoUnidades?: MaterialUnitContext,
  ) {
    if (!nestingDispatch || precioReferencia <= 0) return null;
    if (!isNestingCostingStrategy(estrategiaCosto)) return null;
    const sustrato = nestingDispatch.substrates[0];
    if (sustrato?.kind !== 'sheet') return null;
    // 'simple' vía nesting sólo cuando la unidad NESTEADA es la unidad
    // COMPRADA (placa, chapa, sustrato de montaje). Donde la familia declara
    // el gancho `compraSustrato` (impresión por hoja: los pliegos de
    // impresión se convierten a hojas compradas), o el contexto quedó
    // duplicado por caras (las "hojas" del nesting son pasadas), el camino
    // correcto sigue siendo la fórmula del slot, que ya hace esas
    // conversiones. Las otras 3 estrategias mantienen su comportamiento
    // histórico sin este gate.
    if (estrategiaCosto === 'simple') {
      const tieneConversionCompra = Boolean(
        primitivasDeFamilia(paso.familiaCodigo)?.compraSustrato,
      );
      const carasDuplicadas =
        Number(
          (jobContext as Record<string, unknown>)[KEY_CARAS_DUPLICADAS] ?? 1,
        ) > 1;
      if (tieneConversionCompra || carasDuplicadas) return null;
    }

    const segmentSteps = this.resolverSegmentosCosteoNesting(paso);

    const totalPieces = this.totalPiezasParaCosteo(jobContext);
    const unitsNeeded =
      nestingDispatch.substrates.reduce((acc, sub) => {
        if (sub.kind !== 'sheet') return acc;
        return acc + sub.count;
      }, 0) || Math.ceil(nestingDispatch.cantidadCalculada);

    // Todas las estrategias de placa esperan el precio de UNA placa física,
    // también m2-exact (que internamente lo divide por el área). Un material
    // cotizado por m² no vale lo mismo que su placa: PVC 1,22 × 2,44 consume
    // 2,9768 m² por placa. Usamos la geometría que efectivamente se anidó.
    const areaSustratoM2 = (sustrato.widthMm * sustrato.heightMm) / 1_000_000;
    let precioPlaca =
      normalizarUnidad(unidadPrecio) === 'M2'
        ? precioReferencia * areaSustratoM2
        : precioReferencia;
    if (
      contextoUnidades &&
      unidadPrecio &&
      !['M2', 'HOJA', 'PLACA', 'PLIEGO', 'UNIDAD', 'PIEZA'].includes(
        normalizarUnidad(unidadPrecio) ?? '',
      )
    ) {
      const conversion = materialUnitConversion(
        contextoUnidades,
        unidadPrecio,
        'hoja',
      );
      if (!conversion.ok)
        throw new BadRequestException(
          `No se puede costear la placa: ${conversion.mensaje}`,
        );
      precioPlaca = precioReferencia / conversion.factor;
    }
    const costeo = applyCostingStrategy({
      strategy: estrategiaCosto,
      nesting: {
        algorithm: nestingDispatch.algorithm,
        substrates: nestingDispatch.substrates,
        placements: nestingDispatch.placements,
        metrics: nestingDispatch.metricasRaw,
      },
      unitPrice: precioPlaca,
      totalPieces,
      unitsNeeded,
      pieceWidthMm: jobContext.piezas?.length
        ? undefined : jobContext.medidaCustomMm?.anchoMm,
      pieceHeightMm: jobContext.piezas?.length
        ? undefined : jobContext.medidaCustomMm?.altoMm,
      segmentSteps,
    });
    return {
      ...costeo,
      // No usar breakdown.pricePerM2 aquí: está redondeado para el desglose.
      precioUnidadLinea:
        estrategiaCosto === 'm2-exact'
          ? precioPlaca / areaSustratoM2
          : precioPlaca,
    };
  }

  private resolverSegmentosCosteoNesting(
    paso: PasoCargado,
  ): number[] | undefined {
    const params = (paso.paramsPasoJson ?? {}) as Record<string, unknown>;
    const nestingConfig =
      typeof params.nestingConfig === 'object' &&
      params.nestingConfig !== null &&
      !Array.isArray(params.nestingConfig)
        ? (params.nestingConfig as Record<string, unknown>)
        : {};
    const costingConfig =
      typeof nestingConfig.costing === 'object' &&
      nestingConfig.costing !== null &&
      !Array.isArray(nestingConfig.costing)
        ? (nestingConfig.costing as Record<string, unknown>)
        : {};
    return Array.isArray(costingConfig.segmentSteps)
      ? costingConfig.segmentSteps
          .map((item) => Number(item))
          .filter((item) => Number.isFinite(item) && item > 0 && item <= 100)
          .sort((a, b) => a - b)
      : undefined;
  }

  private totalPiezasParaCosteo(jobContext: JobContext): number {
    const piezas = jobContext.piezas ?? [];
    if (piezas.length > 0) {
      return piezas.reduce((acc, pieza) => acc + pieza.cantidad, 0);
    }
    return Number(jobContext.cantidad ?? 0);
  }

  /**
   * Prorratea las piezas que se gastan con el uso de la máquina. Las piezas de
   * una impresora por hoja se miden en clicks A4 equivalentes; el cabezal del
   * Plotter CAD, en los ml de tinta que atraviesan el cabezal.
   *
   * En las impresoras por hoja, el desgaste NO depende de la cobertura: una
   * hoja al 2% gasta el cilindro igual que una al 60%. En el Plotter CAD, el
   * fabricante declara la vida del cabezal por ml y el driver sale de sumar el
   * consumo de los canales de tinta configurados para el perfil seleccionado.
   *
   *   clicks = pliegos × caras × factorA4   (A4 = 1, A3 = 2; entero, como
   *                                          cuenta el contador del equipo)
   *   cabezal = área × caras × Σ consumo_ml_m2_de_canales
   *   costo   = (precio del repuesto / vida útil) × driver
   *
   * Ver docs/costo-por-click-desgaste-diseno.md
   */
  private calcularDesgasteMaquina(
    paso: PasoCargado,
    jobContext: JobContext,
    nestingDispatch: NestingDispatchResult | null,
    materialPreliminar: {
      id: string;
      atributosVarianteJson?: Record<string, unknown> | null;
      unidadStock?: string | null;
      contextoUnidades?: MaterialUnitContext;
      subfamilia?: string | null;
    } | null,
  ): MaterialEjecutado[] {
    const maquina = paso.maquina;
    const componentes = maquina?.componentesDesgaste ?? [];
    if (!maquina || componentes.length === 0) return [];
    const mermaOperativaPct = PRINTER_TEMPLATES_WITH_MACHINE_CONSUMABLES.has(
      maquina.plantilla,
    )
      ? porcentajeMermaOperativaImpresion(paso)
      : 0;

    let tintaProcesadaTrabajoMl: number | null = null;
    if (
      componentes.some((componente) => componente.unidadDesgaste === 'ml_tinta')
    ) {
      const detallePerfil =
        (paso.perfil?.detalleJson as Record<string, unknown> | null) ??
        ((paso.perfilesDisponibles?.find((p) => p.id === paso.perfilM1Id)
          ?.detalleJson ?? null) as Record<string, unknown> | null);
      const perfilId = paso.perfil?.id ?? paso.perfilM1Id;
      const channels = getPerfilConsumableChannels(
        detallePerfil,
        maquina.parametrosTecnicosJson ?? null,
        this.resolverModoColorEfectivoConsumibles(paso, jobContext),
      );
      const nivelCobertura = this.resolverCoberturaComercial(paso, jobContext);
      let consumoTintaMlM2 = 0;
      let consumosCompletos = channels.length > 0;
      for (const channel of channels) {
        const consumible = this.findConsumibleMaquina(
          maquina.consumibles ?? [],
          perfilId,
          channel,
        );
        if (!consumible) {
          consumosCompletos = false;
          break;
        }
        const consumo = consumoGm2DeCobertura(consumible, nivelCobertura);
        if (!Number.isFinite(consumo) || consumo <= 0) {
          consumosCompletos = false;
          break;
        }
        consumoTintaMlM2 += consumo;
      }
      const areaImpresaM2 = this.calcularAreaImpresaConsumiblesM2(
        paso,
        jobContext,
        nestingDispatch,
        materialPreliminar,
      );
      if (consumosCompletos && consumoTintaMlM2 > 0 && areaImpresaM2 > 0) {
        tintaProcesadaTrabajoMl =
          consumoTintaMlM2 *
          areaImpresaM2 *
          this.resolverCarasConsumible(paso, jobContext);
      }
    }

    let clicks: number | null = null;
    const getClicks = () => {
      if (clicks !== null) return clicks;
      // El desgaste tradicional lo declara la familia: impresión por hoja
      // usa clicks A4. El cabezal por ml no necesita esa primitiva.
      const codigoDesgaste = primitivasDeFamilia(paso.familiaCodigo)?.desgaste;
      const primitivaDesgaste = codigoDesgaste
        ? REGISTRO_DESGASTE[codigoDesgaste]
        : undefined;
      clicks = primitivaDesgaste
        ? primitivaDesgaste(paso, jobContext, nestingDispatch, {
            resolverCantidad: (p, jc, nd) => this.resolverCantidad(p, jc, nd),
            carasConsumible: (p, jc) => this.resolverCarasConsumible(p, jc),
            factorVelocidad: (p, jc, nd) =>
              this.factorVelocidadDelPaso(p, jc, nd),
          })
        : 0;
      return clicks;
    };

    // Un trabajo en blanco y negro mueve sólo el drum negro: las piezas de
    // color no giran y no se cobran.
    const modoColor = this.resolverModoColorEfectivoConsumibles(
      paso,
      jobContext,
    );
    const esColor = modoColor !== 'BN';

    const ejecutados: MaterialEjecutado[] = [];
    for (const componente of componentes) {
      if (componente.soloColor && !esColor) continue;

      const vidaUtil = this.numeroPositivo(componente.vidaUtilEstimada);
      if (!vidaUtil) continue;

      // El precio de la variante manda; el suelto es para el repuesto que
      // todavía no está dado de alta en inventario.
      const precioRepuesto =
        (componente.materiaPrimaVariante?.activo === false ||
        componente.materiaPrimaVariante?.materiaPrimaActiva === false
          ? null
          : this.numeroPositivo(
              componente.materiaPrimaVariante?.precioReferencia,
            )) ?? this.numeroPositivo(componente.precioUnitario);
      if (!precioRepuesto) continue;

      const porMlTinta = componente.unidadDesgaste === 'ml_tinta';
      const cantidadTrabajo = porMlTinta
        ? tintaProcesadaTrabajoMl
        : getClicks();
      if (!cantidadTrabajo || cantidadTrabajo <= 0) continue;
      const desglose = desglosarMermaOperativa(
        cantidadTrabajo,
        mermaOperativaPct,
      );
      const cantidad = desglose.cantidadTotal;
      const costoPorUnidad = precioRepuesto / vidaUtil;
      const costoTotal = costoPorUnidad * cantidad;

      ejecutados.push({
        slotCodigo: `desgaste_${componente.id}`,
        slotNombre: componente.nombre,
        slotRol: 'desgaste',
        materialVarianteId: componente.materiaPrimaVarianteId ?? '',
        materialNombre: componente.nombre,
        materialSku: componente.materiaPrimaVariante?.sku ?? '',
        materialDisplayName: componente.nombre,
        materiaPrimaNombre: componente.nombre,
        tipoLineaCosto: 'DESGASTE_MAQUINA',
        cantidad,
        unidad: porMlTinta ? 'ml' : 'a4_equiv',
        precioUnitario: costoPorUnidad,
        costoTotal,
        mermaAdicional:
          desglose.cantidadMerma > 0
            ? {
                porcentaje: desglose.porcentaje,
                cantidadTrabajo: desglose.cantidadTrabajo,
                cantidadMerma: desglose.cantidadMerma,
              }
            : undefined,
        estrategiaCosto: porMlTinta ? 'costo_por_ml_tinta' : 'costo_por_click',
        // La pieza la declara la máquina, no un slot que alguien elija.
        modoSeleccion: 'MAQUINA_DESGASTE',
      });
    }

    return ejecutados;
  }

  /**
   * Clicks A4-equivalentes que consume el paso: lo que contaría el contador
   * de la máquina. Cada cara impresa de cada pliego es un click, y un pliego
   * más grande que un A4 cuenta como los A4 que entran en él, redondeado
   * para arriba (un SRA3 son 2 clicks, no 2,31).
   */
  private calcularConsumiblesMaquina(
    paso: PasoCargado,
    jobContext: JobContext,
    nestingDispatch: NestingDispatchResult | null,
    errores: ErrorMotor[],
    materialPreliminar: {
      id: string;
      atributosVarianteJson?: Record<string, unknown> | null;
      unidadStock?: string | null;
      contextoUnidades?: MaterialUnitContext;
      subfamilia?: string | null;
    } | null,
  ): MaterialEjecutado[] {
    const maquina = paso.maquina;
    if (
      !maquina ||
      !PRINTER_TEMPLATES_WITH_MACHINE_CONSUMABLES.has(maquina.plantilla)
    ) {
      return [];
    }
    // [Etapa A] `sinConsumiblesMaquina` lo declara la familia; la mitad del
    // perfil CORTE queda: un perfil de corte no gasta tinta sea cual sea la
    // familia.
    if (
      familiaSinConsumiblesMaquina(paso.familiaCodigo) ||
      paso.perfil?.tipoPerfil === 'CORTE'
    ) {
      return [];
    }

    const perfilDetalle =
      (paso.perfil?.detalleJson as Record<string, unknown> | null) ??
      ((paso.perfilesDisponibles?.find((p) => p.id === paso.perfilM1Id)
        ?.detalleJson ?? null) as Record<string, unknown> | null);
    const modoColorEfectivo = this.resolverModoColorEfectivoConsumibles(
      paso,
      jobContext,
    );
    const channels = getPerfilConsumableChannels(
      perfilDetalle,
      maquina.parametrosTecnicosJson ?? null,
      modoColorEfectivo,
    );

    if (channels.length === 0) {
      errores.push({
        codigo: 'consumibles_maquina_sin_canales',
        severidad: 'ERROR',
        mensaje: `El paso ${paso.rutaPasoOrden} usa una impresora, pero el perfil no declara canales de color.`,
        rutaPasoId: paso.rutaPasoId,
        rutaPasoOrden: paso.rutaPasoOrden,
        familiaCodigo: paso.familiaCodigo,
        sugerencia:
          'Revisar el perfil operativo de la máquina y completar el campo Colores.',
      });
      return [];
    }

    const areaImpresaTrabajoM2 = this.calcularAreaImpresaConsumiblesM2(
      paso,
      jobContext,
      nestingDispatch,
      materialPreliminar,
    );
    const areaImpresa = desglosarMermaOperativa(
      areaImpresaTrabajoM2,
      porcentajeMermaOperativaImpresion(paso),
    );
    const caras = this.resolverCarasConsumible(paso, jobContext);
    // Área CERO = trabajo cero (ej. un ítem que sólo lleva un paso opcional y no
    // imprime): 0 unidades ⇒ 0 consumibles, no es un error. Sólo un área inválida
    // (NaN o negativa) sí lo es.
    if (areaImpresaTrabajoM2 === 0) {
      return [];
    }
    if (!Number.isFinite(areaImpresaTrabajoM2) || areaImpresaTrabajoM2 < 0) {
      errores.push({
        codigo: 'consumibles_maquina_area_invalida',
        severidad: 'ERROR',
        mensaje: `No se pudo calcular el área impresa para los consumibles del paso ${paso.rutaPasoOrden}.`,
        rutaPasoId: paso.rutaPasoId,
        rutaPasoOrden: paso.rutaPasoOrden,
        familiaCodigo: paso.familiaCodigo,
        sugerencia:
          'Revisar medidas del producto, nesting o dimensiones del sustrato principal.',
      });
      return [];
    }

    const consumibles = maquina.consumibles ?? [];
    const ejecutados: MaterialEjecutado[] = [];

    // Nivel de cobertura del trabajo (borrador/normal/alta): modula el g/m² de
    // tóner sin tocar la resolución de perfil. Sin señal → Normal (= consumoBase).
    const nivelCobertura = this.resolverCoberturaComercial(paso, jobContext);

    for (const channel of channels) {
      // El tóner/tinta del PERFIL gana; el declarado a nivel máquina queda
      // como respaldo de las láser cargadas antes de que el consumo pudiera
      // variar por perfil (2026-07-28).
      const consumible = this.findConsumibleMaquina(
        consumibles,
        paso.perfil?.id ?? paso.perfilM1Id,
        channel,
      );

      if (!consumible) {
        errores.push({
          codigo: 'consumible_maquina_faltante',
          severidad: 'ERROR',
          mensaje: `Falta configurar el consumible ${channel} en la máquina ${maquina.nombre}.`,
          rutaPasoId: paso.rutaPasoId,
          rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          contexto: {
            maquinaId: maquina.id,
            perfilId: paso.perfil?.id ?? paso.perfilM1Id,
            channel,
          },
          sugerencia:
            'Ir a Maquinaria > Consumibles y vincular una variante activa para ese canal.',
        });
        continue;
      }

      // g/m² del nivel de cobertura elegido; sin columna (o sin nivel) cae al
      // consumoBase, que equivale a la columna Normal (backfill de la migración).
      const consumoBase = consumoGm2DeCobertura(consumible, nivelCobertura);
      if (!Number.isFinite(consumoBase) || consumoBase <= 0) {
        errores.push({
          codigo: 'consumible_maquina_sin_consumo',
          severidad: 'ERROR',
          mensaje: `El consumible ${consumible.nombre} no tiene consumo base valido.`,
          rutaPasoId: paso.rutaPasoId,
          rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          sugerencia:
            'Completar el consumo por m² del consumible en Maquinaria.',
        });
        continue;
      }

      const precioReferencia = consumible.materialVariante.precioReferencia;
      if (
        consumible.materialVariante.activo === false ||
        consumible.materialVariante.materiaPrimaActiva === false
      ) {
        errores.push({
          codigo: 'consumible_maquina_inactivo',
          severidad: 'ERROR',
          mensaje: `La variante ${consumible.materialVariante.sku} vinculada a la máquina está inactiva.`,
          rutaPasoId: paso.rutaPasoId,
          rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          sugerencia:
            'Vincular un consumible cuya variante y materia prima estén activas.',
        });
        continue;
      }
      if (
        precioReferencia == null ||
        !Number.isFinite(precioReferencia) ||
        precioReferencia <= 0
      ) {
        errores.push({
          codigo: 'consumible_maquina_sin_precio',
          severidad: 'ERROR',
          mensaje: `La variante ${consumible.materialVariante.sku} necesita un precio válido y su unidad confirmada en la ficha de materiales.`,
          rutaPasoId: paso.rutaPasoId,
          rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          sugerencia:
            'Completar el precio, su unidad y la equivalencia de compra y uso en la ficha del material.',
        });
        continue;
      }

      const cantidadTrabajo = consumoBase * areaImpresa.cantidadTrabajo * caras;
      const cantidadMerma = consumoBase * areaImpresa.cantidadMerma * caras;
      const cantidad = cantidadTrabajo + cantidadMerma;
      const precioUnitario = precioPorUnidadDeConsumo(
        precioReferencia,
        consumible.materialVariante.unidadStock,
        consumible.unidad,
        consumible.rendimientoEstimado,
        consumible.materialVariante.contextoUnidades,
      );
      const costoTotal = cantidad * precioUnitario;

      ejecutados.push({
        slotCodigo: `consumible_maquina:${channel}`,
        materialVarianteId: consumible.materialVariante.id,
        contextoUnidadesSnapshot: consumible.materialVariante.contextoUnidades,
        materialNombre: consumible.materialVariante.sku,
        materialSku: consumible.materialVariante.sku,
        materialDisplayName: this.getConsumibleMaterialDisplayName(
          channel,
          consumible.materialVariante,
        ),
        materiaPrimaNombre:
          consumible.materialVariante.materiaPrimaNombre ?? null,
        materiaPrimaTemplateId:
          consumible.materialVariante.materiaPrimaTemplateId ?? null,
        materiaPrimaTipoTecnico:
          consumible.materialVariante.materiaPrimaTipoTecnico ?? null,
        atributosVarianteJson:
          consumible.materialVariante.atributosVarianteJson ?? null,
        tipoLineaCosto: 'CONSUMIBLE_MAQUINA',
        cantidad,
        unidad: consumible.unidad,
        precioUnitario,
        costoTotal,
        mermaAdicional:
          cantidadMerma > 0
            ? {
                porcentaje: areaImpresa.porcentaje,
                cantidadTrabajo,
                cantidadMerma,
              }
            : undefined,
        estrategiaCosto: 'consumo_maquina_por_m2',
        modoSeleccion: 'MAQUINA_CONSUMIBLE',
      });
    }

    if (maquina.plantilla.toLowerCase() === 'duplicadora_digital') {
      const master = consumibles.find(
        (item) =>
          item.activo &&
          isDuplicatorMasterDetail(
            (item.detalleJson as Record<string, unknown> | null) ?? null,
          ),
      );
      if (!master) {
        errores.push({
          codigo: 'consumible_maquina_master_faltante',
          severidad: 'ERROR',
          mensaje: `Falta configurar el rollo máster en la máquina ${maquina.nombre}.`,
          rutaPasoId: paso.rutaPasoId,
          rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          sugerencia:
            'Ir a Maquinaria > Consumibles y vincular el máster de la duplicadora.',
        });
      } else {
        const precioReferencia = master.materialVariante.precioReferencia;
        const rendimiento = Number(master.rendimientoEstimado ?? 0);
        const varianteActiva =
          master.materialVariante.activo !== false &&
          master.materialVariante.materiaPrimaActiva !== false;
        if (
          !varianteActiva ||
          !Number.isFinite(rendimiento) ||
          rendimiento <= 0
        ) {
          errores.push({
            codigo: 'consumible_maquina_master_invalido',
            severidad: 'ERROR',
            mensaje: `El máster de ${maquina.nombre} está inactivo o no declara cuántos másteres rinde el rollo.`,
            rutaPasoId: paso.rutaPasoId,
            rutaPasoOrden: paso.rutaPasoOrden,
            familiaCodigo: paso.familiaCodigo,
          });
        } else if (
          precioReferencia == null ||
          !Number.isFinite(precioReferencia) ||
          precioReferencia <= 0
        ) {
          errores.push({
            codigo: 'consumible_maquina_master_sin_precio',
            severidad: 'ERROR',
            mensaje: `La variante ${master.materialVariante.sku} necesita un precio válido y su unidad confirmada en la ficha de materiales.`,
            rutaPasoId: paso.rutaPasoId,
            rutaPasoOrden: paso.rutaPasoOrden,
            familiaCodigo: paso.familiaCodigo,
          });
        } else {
          const cantidad = duplicatorMasterQuantity(caras);
          const precioUnitario = precioReferencia / rendimiento;
          ejecutados.push({
            slotCodigo: 'consumible_maquina:master',
            materialVarianteId: master.materialVariante.id,
            contextoUnidadesSnapshot: master.materialVariante.contextoUnidades,
            materialNombre: master.materialVariante.sku,
            materialSku: master.materialVariante.sku,
            materialDisplayName:
              master.materialVariante.materiaPrimaNombre ?? master.nombre,
            materiaPrimaNombre:
              master.materialVariante.materiaPrimaNombre ?? null,
            materiaPrimaTemplateId:
              master.materialVariante.materiaPrimaTemplateId ?? null,
            materiaPrimaTipoTecnico:
              master.materialVariante.materiaPrimaTipoTecnico ?? null,
            atributosVarianteJson:
              master.materialVariante.atributosVarianteJson ?? null,
            tipoLineaCosto: 'CONSUMIBLE_MAQUINA',
            cantidad,
            unidad: 'unidad',
            precioUnitario,
            costoTotal: cantidad * precioUnitario,
            estrategiaCosto: 'master_por_original_y_cara',
            modoSeleccion: 'MAQUINA_CONSUMIBLE',
          });
        }
      }
    }

    return ejecutados;
  }

  private findConsumibleMaquina(
    consumibles: NonNullable<
      NonNullable<PasoCargado['maquina']>['consumibles']
    >,
    perfilId: string | null | undefined,
    channel: ConsumableChannel,
    /** Sólo para callers que quieran el de la máquina por delante. */
    preferGlobal = false,
  ) {
    const matchesChannel = (consumible: (typeof consumibles)[number]) =>
      consumible.activo &&
      getConsumableChannelFromDetail(
        (consumible.detalleJson as Record<string, unknown> | null) ?? null,
      ) === channel;

    const global = consumibles.find(
      (consumible) =>
        matchesChannel(consumible) && consumible.perfilOperativoId === null,
    );
    const scoped = consumibles.find(
      (consumible) =>
        matchesChannel(consumible) && consumible.perfilOperativoId === perfilId,
    );

    return (preferGlobal ? (global ?? scoped) : (scoped ?? global)) ?? null;
  }

  /**
   * Si el paso toma su medida de una personalización (paramsPasoJson.fuenteMedida
   * = 'personalizacion:<codigo>'), devuelve su área en m² del jobContext
   * (personalizacion_<codigo>_areaM2). Devuelve null si el paso usa la medida
   * global del producto (comportamiento por defecto).
   * Ver docs/personalizaciones-diseno.md
   */
  private areaPersonalizacionM2(
    paso: PasoCargado,
    jobContext: JobContext,
  ): number | null {
    const params = paso.paramsPasoJson;
    if (!params || typeof params !== 'object' || Array.isArray(params)) {
      return null;
    }
    const rec = params as Record<string, unknown>;
    const PREFIX = 'personalizacion:';
    // Multi-selección (nuevo): array de códigos que este paso imprime/costea
    // JUNTOS (ej. varias estampas en un mismo DTF). El área es la SUMA.
    const codigos: string[] = [];
    if (Array.isArray(rec.fuenteMedidaPersonalizaciones)) {
      for (const c of rec.fuenteMedidaPersonalizaciones) {
        if (typeof c === 'string' && c.trim()) codigos.push(c.trim());
      }
    }
    // Legacy: single string 'personalizacion:<codigo>'.
    if (codigos.length === 0) {
      const fuente = rec.fuenteMedida;
      if (typeof fuente === 'string' && fuente.startsWith(PREFIX)) {
        const c = fuente.slice(PREFIX.length).trim();
        if (c) codigos.push(c);
      }
    }
    if (codigos.length === 0) return null;
    // El paso está marcado con personalización(es): usamos la suma de sus áreas
    // (0 si todavía no hay medidas cargadas), NO caemos al área global.
    let total = 0;
    for (const codigo of codigos) {
      const area = Number(
        (jobContext as Record<string, unknown>)[
          `personalizacion_${codigo}_areaM2`
        ],
      );
      if (Number.isFinite(area) && area > 0) total += area;
    }
    return total;
  }

  private calcularAreaImpresaConsumiblesM2(
    paso: PasoCargado,
    jobContext: JobContext,
    nestingDispatch: NestingDispatchResult | null,
    materialPreliminar: {
      id: string;
      unidadStock?: string | null;
      contextoUnidades?: MaterialUnitContext;
      atributosVarianteJson?: Record<string, unknown> | null;
      subfamilia?: string | null;
    } | null,
  ) {
    // Prioridad máxima: si el paso decora una personalización, su área es la de
    // la personalización (film DTF), no el área global del producto.
    const areaPersonalizacion = this.areaPersonalizacionM2(paso, jobContext);
    if (areaPersonalizacion !== null) return areaPersonalizacion;

    if (nestingDispatch) {
      const area = areaImpresaTrabajoDesdeNestingM2(
        nestingDispatch,
        this.totalPiezasParaCosteo(jobContext),
      );
      if (area > 0) return area;
    }

    const areaPliegoImpresion = this.calcularM2DesdePliegoImpresion(
      paso,
      jobContext,
      nestingDispatch,
    );
    if (areaPliegoImpresion > 0) return areaPliegoImpresion;

    const attrs = materialPreliminar?.atributosVarianteJson ?? null;
    if (!esSustratoRollo(materialPreliminar)) {
      const areaSustratoM2 = this.getAreaM2FromAttrs(attrs);
      if (areaSustratoM2 > 0) {
        const cantidad = this.resolverCantidad(
          paso,
          jobContext,
          nestingDispatch,
        );
        if (cantidad > 0) return areaSustratoM2 * cantidad;
      }
    }

    const ctx = jobContext as Record<string, unknown>;
    const explicitM2 = Number(
      ctx.m2 ?? ctx.areaM2 ?? ctx.metrosCuadrados ?? ctx.m2_impresos ?? 0,
    );
    if (Number.isFinite(explicitM2) && explicitM2 > 0) return explicitM2;

    const piezasM2 = this.calcularM2DesdePiezas(jobContext);
    if (piezasM2 > 0) return piezasM2;

    if (jobContext.medidaCustomMm) {
      const cantidad = this.resolverCantidad(paso, jobContext, nestingDispatch);
      return (
        (jobContext.medidaCustomMm.anchoMm *
          jobContext.medidaCustomMm.altoMm *
          cantidad) /
        1_000_000
      );
    }

    return 0;
  }

  private getAreaM2FromAttrs(attrs: Record<string, unknown> | null) {
    if (!attrs) return 0;
    const anchoMm = Number(attrs.anchoMm ?? attrs.widthMm ?? 0);
    const largoMm = Number(
      attrs.largoMm ?? attrs.altoMm ?? attrs.heightMm ?? 0,
    );
    if (
      Number.isFinite(anchoMm) &&
      anchoMm > 0 &&
      Number.isFinite(largoMm) &&
      largoMm > 0
    ) {
      return (anchoMm * largoMm) / 1_000_000;
    }

    const anchoCm = Number(attrs.ancho ?? attrs.widthCm ?? 0);
    const largoCm = Number(attrs.alto ?? attrs.largo ?? attrs.heightCm ?? 0);
    if (
      Number.isFinite(anchoCm) &&
      anchoCm > 0 &&
      Number.isFinite(largoCm) &&
      largoCm > 0
    ) {
      return (anchoCm * largoCm) / 10_000;
    }

    return 0;
  }

  private resolverCarasConsumible(paso: PasoCargado, jobContext: JobContext) {
    const ctx = jobContext as Record<string, unknown>;
    const override = Number(
      ctx[`caras_${paso.configPasoId}`] ?? ctx[`caras_${paso.rutaPasoId}`] ?? 0,
    );
    if (override === 1 || override === 2) return override;
    if (typeof jobContext.caras === 'number' && jobContext.caras > 0) {
      return jobContext.caras;
    }
    const detalle = (paso.perfil?.detalleJson ?? {}) as Record<string, unknown>;
    return detalle.caras === 'DOBLE_FAZ' ? 2 : 1;
  }

  /**
   * F.2.5 — Resuelve qué material concreto usar según el modo de selección.
   *
   * Modos soportados:
   *  - HARDCODED: usa slot.materialVariante directamente
   *  - COMERCIAL_ELIGE: lee del JobContext la elección explícita del comercial
   *    (key: `slotMaterial_<configPasoId>_<slotCodigo>`; compat temporal con
   *    `slotMaterial_<slotCodigo>`). Si no eligió, no resuelve material.
   *  - MOTOR_ELIGE_AUTO: aplica criterio del slot
   *    (MENOR_COSTO / MAYOR_APROVECHAMIENTO / MENOR_CAPACIDAD_QUE_CUMPLA)
   */
  private async resolverMaterialSlot(
    tenantId: string,
    slot: PasoCargado['slots'][number],
    jobContext: JobContext,
    /**
     * G-M7: si se pasa `paso`, MAYOR_APROVECHAMIENTO ejecuta el dispatcher
     * de nesting con CADA candidato y elige el de mayor aprovechamientoPct
     * (en vez de la heurística "más ancho"). Si no se pasa, mantiene la
     * heurística (compat para callers que no necesitan nesting real).
     */
    paso?: PasoCargado,
  ): Promise<{
    id: string;
    sku: string;
    nombreVariante?: string | null;
    materiaPrimaId?: string | null;
    materiaPrimaNombre?: string | null;
    canonicalMaterialKey?: string | null;
    materiaPrimaTemplateId?: string | null;
    materiaPrimaTipoTecnico?: string | null;
    precioReferencia: number | null;
    unidadStock?: string | null;
    contextoUnidades?: MaterialUnitContext;
    subfamilia?: string | null;
    atributosVarianteJson?: Record<string, unknown> | null;
  } | null> {
    const tubosLed = paso && resolverFamilia(paso.familiaCodigo)?.slotsRequeridos
      .find((decl) => decl.codigo === slot.slotCodigo)?.seleccionTubosLed;
    if (tubosLed && paso) {
      const ids = this.getSlotCandidatoVarianteIds(slot);
      const elegida = this.getEleccionMaterialComercial(slot, jobContext, paso);
      const candidatas = slot.modoSeleccion === 'HARDCODED'
        ? [slot.materialVariante].filter(v => v && v.activo !== false && v.materiaPrimaActiva !== false)
        : slot.modoSeleccion === 'HEREDA_DE_PASO' && slot.materialHeredado
          ? [await this.resolverMaterialSlot(tenantId, slot.materialHeredado.slot, jobContext, slot.materialHeredado.paso)]
          : elegida && ids.includes(elegida)
            ? [await this.cargarVariantePorId(tenantId, elegida)]
            : !elegida && slot.modoSeleccion === 'MOTOR_ELIGE_AUTO'
              ? await Promise.all(ids.map(id => this.cargarVariantePorId(tenantId, id))) : [];
      const validas = candidatas.filter((v): v is NonNullable<typeof v> => v != null &&
        (!slot.criterioFiltroCampo || jobContext[slot.criterioFiltroCampo] == null || jobContext[slot.criterioFiltroCampo] === '' ||
          textoPrimitivo(v.atributosVarianteJson?.[slot.criterioFiltroCampo]) === textoPrimitivo(jobContext[slot.criterioFiltroCampo])));
      // Comparar costos por tubo aun si el inventario se expresa en packs.
      const porUnidad = validas.flatMap(v => {
        const conversion = materialUnitConversion(v.contextoUnidades ?? {
          unidadStock: v.unidadStock ?? 'unidad', unidadCompra: 'unidad', atributos: v.atributosVarianteJson ?? {},
        }, 'unidad', v.unidadStock ?? 'unidad');
        return conversion.ok ? [{ ...v, precioReferencia: v.precioReferencia == null ? null : v.precioReferencia * conversion.factor }] : [];
      });
      const seleccion = seleccionarTubosLed(porUnidad, jobContext, this.paramsEfectivosDelPaso(paso, jobContext));
      return validas.find(v => v.id === seleccion?.id) ?? null;
    }
    const fuenteTira = paso && resolverFamilia(paso.familiaCodigo)?.slotsRequeridos
      .find((decl) => decl.codigo === slot.slotCodigo)?.dimensionamientoFuenteTira;
    if (fuenteTira && paso) {
      const derivacion = derivacionesDelJobContext(jobContext)[paso.configPasoId];
      if (!derivacion || derivacion.diagnostico) return null;
      const ids = this.getSlotCandidatoVarianteIds(slot);
      const elegida = this.getEleccionMaterialComercial(slot, jobContext, paso);
      const heredada = slot.modoSeleccion === 'HEREDA_DE_PASO' && slot.materialHeredado
        ? await this.resolverMaterialSlot(tenantId, slot.materialHeredado.slot, jobContext, slot.materialHeredado.paso)
        : null;
      const candidatas = slot.modoSeleccion === 'HARDCODED'
        ? [slot.materialVariante].filter((v) => v && v.activo !== false && v.materiaPrimaActiva !== false)
        : slot.modoSeleccion === 'HEREDA_DE_PASO' ? [heredada]
        : elegida && ids.includes(elegida)
          ? [await this.cargarVariantePorId(tenantId, elegida)]
          : !elegida && slot.modoSeleccion === 'MOTOR_ELIGE_AUTO'
            ? await Promise.all(ids.map(id => this.cargarVariantePorId(tenantId, id)))
            : [];
      const filtro = slot.criterioFiltroCampo;
      const valor = filtro ? jobContext[filtro] : undefined;
      const validas = candidatas.filter((v): v is NonNullable<typeof v> =>
        v != null && (!filtro || valor == null || valor === '' || textoPrimitivo(v.atributosVarianteJson?.[filtro]) === textoPrimitivo(valor)));
      const plan = seleccionarFuentesTira(validas, derivacion.magnitudes);
      if (!plan) {
        derivacion.diagnostico = {
          codigo: 'tira_led_sin_fuente_compatible',
          mensaje: `No hay una fuente utilizable de ${derivacion.magnitudes.tensionV} V para la tira LED.`,
          sugerencia: 'Revisá tensión, corriente en A, precio y selección de las fuentes de este paso.',
        };
        return null;
      }
      derivacion.magnitudes.fuentes = plan.cantidad * Number(jobContext.cantidad ?? 1);
      const traza = derivacion.traza?.iluminacionTira as Record<string, unknown> | undefined;
      if (traza) traza.fuentes = {
        porCartel: plan.cantidad, capacidadW: plan.capacidadW, corrienteA: plan.corrienteA,
        consumoMaximoPorFuenteW: plan.consumoMaximoPorFuenteW,
      };
      return plan.variante;
    }
    if (slot.modoSeleccion === 'HEREDA_DE_PASO') {
      return slot.materialHeredado
        ? this.resolverMaterialSlot(
            tenantId,
            slot.materialHeredado.slot,
            jobContext,
            slot.materialHeredado.paso,
          )
        : null;
    }
    if (slot.modoSeleccion === 'HARDCODED') {
      const variante = slot.materialVariante;
      if (
        !variante ||
        variante.activo === false ||
        variante.materiaPrimaActiva === false ||
        !Number.isFinite(Number(variante.precioReferencia)) ||
        Number(variante.precioReferencia) <= 0
      ) {
        return null;
      }
      return variante;
    }

    const candidatoVarianteIds = this.getSlotCandidatoVarianteIds(slot);
    if (candidatoVarianteIds.length === 0) return null;

    const eleccionExplicita = this.getEleccionMaterialComercial(
      slot,
      jobContext,
      paso,
    );

    if (slot.modoSeleccion === 'COMERCIAL_ELIGE') {
      return eleccionExplicita &&
        candidatoVarianteIds.includes(eleccionExplicita)
        ? await this.cargarVariantePorId(tenantId, eleccionExplicita)
        : null;
    }

    if (slot.modoSeleccion === 'MOTOR_ELIGE_AUTO') {
      if (eleccionExplicita) {
        if (!candidatoVarianteIds.includes(eleccionExplicita)) return null;
        return await this.cargarVariantePorId(tenantId, eleccionExplicita);
      }

      // Cargar todos los candidatos con su info
      const variantes = await Promise.all(
        candidatoVarianteIds.map((variantId) =>
          this.cargarVariantePorId(tenantId, variantId),
        ),
      );
      const todos = variantes.filter(
        (v): v is NonNullable<typeof v> => v != null,
      );
      // Filtro previo: si el slot declara `criterioFiltroCampo` y el JobContext
      // trae ese campo, sólo entran las variantes cuyo atributo homónimo coincide
      // (ej. anillo: tipoAnillo = 'ESPIRAL_PLASTICO' vs 'WIRE_O'). Así el Ø auto
      // se elige DENTRO del tipo pedido. Sin señal en el JobContext → no filtra.
      const filtroCampo = slot.criterioFiltroCampo ?? '';
      const filtroValor = filtroCampo
        ? (jobContext as Record<string, unknown>)[filtroCampo]
        : undefined;
      const validos =
        filtroCampo && filtroValor != null && filtroValor !== ''
          ? todos.filter((v) => {
              const attrs = v.atributosVarianteJson ?? {};
              return (
                textoPrimitivo(attrs[filtroCampo]) ===
                textoPrimitivo(filtroValor)
              );
            })
          : todos;
      if (validos.length === 0) return null;

      // Selección por capacidad DE FÁBRICA: la familia puede declarar en su
      // slot un `criterioCapacidadDefault` (la fuente LED se elige por los
      // watts derivados) — sin obligar al modelador a configurar los tres
      // campos del criterio; el slot de DB pisa cualquiera si los trae.
      // (docs/derivadores-geometricos-diseno.md §4.2)
      const capacidadDefault = paso
        ? resolverFamilia(paso.familiaCodigo)?.slotsRequeridos.find(
            (s) => s.codigo === slot.slotCodigo,
          )?.criterioCapacidadDefault
        : undefined;
      const criterio =
        slot.criterioMotorAuto ??
        (capacidadDefault ? 'MENOR_CAPACIDAD_QUE_CUMPLA' : 'MENOR_COSTO');

      if (criterio === 'MENOR_COSTO') {
        // Comparar importes en una misma unidad: 50/caja puede ser más barato
        // que 6/unidad cuando cada caja contiene 10 unidades.
        const unidadComparable = unidadEfectivaDeFormula(
          slot.formula ?? 'fijo',
          validos[0].unidadStock,
        );
        return validos
          .map((variante) => ({
            variante,
            precio: precioMaterialPorUnidadDeConsumo(
              Number(variante.precioReferencia),
              variante.unidadStock,
              unidadComparable,
              variante.atributosVarianteJson,
              variante.materiaPrimaTemplateId,
              variante.contextoUnidades,
            ),
          }))
          .filter((item) => Number.isFinite(item.precio) && item.precio > 0)
          .sort((a, b) => a.precio - b.precio)[0]?.variante ?? null;
      }

      if (criterio === 'MAYOR_APROVECHAMIENTO') {
        // G-M7: si recibimos `paso`, corremos el dispatcher de nesting con cada
        // candidato y elegimos el de mayor `aprovechamientoPct`. Si el dispatcher
        // no aplica para ningún candidato (familia no soportada), caemos a la
        // heurística histórica (más ancho = mejor para rollos).
        if (paso) {
          const evaluados = await Promise.all(
            validos.map(async (v) => {
              const dispatch = await runNestingForPaso(
                paso,
                jobContext,
                {
                  id: v.id,
                  atributosVarianteJson: v.atributosVarianteJson ?? null,
                  subfamilia: v.subfamilia ?? null,
                  materiaPrimaTemplateId: v.materiaPrimaTemplateId ?? null,
                  materiaPrimaTipoTecnico: v.materiaPrimaTipoTecnico ?? null,
                  unidadStock: v.unidadStock ?? null,
                },
                this.opcionesNesting(tenantId),
              );
              return { v, aprovechamiento: dispatch?.aprovechamientoPct ?? -1 };
            }),
          );
          const conNesting = evaluados.filter((e) => e.aprovechamiento >= 0);
          if (conNesting.length > 0) {
            conNesting.sort((a, b) => b.aprovechamiento - a.aprovechamiento);
            return conNesting[0].v;
          }
          // Ningún candidato cubierto por nesting → fallback heurístico.
        }
        // Heurística (fallback): el más ancho gana (favorece rollos grandes).
        return validos.sort((a, b) => {
          const attrsA = a.atributosVarianteJson ?? {};
          const attrsB = b.atributosVarianteJson ?? {};
          const anchoA = Number(attrsA.anchoMm ?? attrsA.ancho ?? 0);
          const anchoB = Number(attrsB.anchoMm ?? attrsB.ancho ?? 0);
          return anchoB - anchoA;
        })[0];
      }

      if (criterio === 'MENOR_CAPACIDAD_QUE_CUMPLA') {
        // Necesita criterioInputCampo del JobContext y criterioMaterialCampo de cada
        // variante. El campo de capacidad se lee de atributosVarianteJson (ver
        // seleccion-capacidad.ts): sin esto cap=0 y el motor no auto-selecciona.
        const inputCampo =
          slot.criterioInputCampo ?? capacidadDefault?.inputCampo ?? '';
        const materialCampo =
          slot.criterioMaterialCampo ?? capacidadDefault?.materialCampo ?? '';
        let inputValor = Number(
          (jobContext as Record<string, unknown>)[inputCampo] ?? 0,
        );
        if (!inputCampo && capacidadDefault?.inputMagnitud && paso) {
          // `inputMagnitud`: el requisito sale de la derivación cacheada del
          // MISMO paso (los watts todavía no se publicaron como output — los
          // outputs se calculan al final del paso).
          inputValor = Number(
            derivacionesDelJobContext(jobContext)[paso.configPasoId]
              ?.magnitudes[capacidadDefault.inputMagnitud] ?? 0,
          );
        }
        return seleccionarMenorCapacidadQueCumpla(
          validos,
          materialCampo,
          inputValor,
        );
      }
    }

    return null;
  }

  private getSlotCandidatoVarianteIds(slot: PasoCargado['slots'][number]) {
    return Array.from(
      new Set(
        slot.candidatos.flatMap((candidato) => {
          const variantIds = candidato.variantes.map((v) => v.varianteId);
          return candidato.defaultVarianteId
            ? [candidato.defaultVarianteId, ...variantIds]
            : variantIds;
        }),
      ),
    );
  }

  /**
   * Conserva los anchos que seguían disponibles cuando MOTOR_ELIGE_AUTO tomó
   * su decisión individual. El lote compuesto vuelve a correr el nesting con
   * estas alternativas y decide por costo real consolidado. Una elección
   * comercial explícita no entra acá: en ese caso el ancho queda fijado.
   */
  private async resolverOpcionesNestingRollo(args: {
    tenantId: string;
    paso: PasoCargado;
    slot: PasoCargado['slots'][number];
    jobContext: JobContext;
    nestingDispatch: NestingDispatchResult | null;
    unidadConsumo: string;
  }): Promise<MaterialEjecutado['opcionesNestingRollo'] | undefined> {
    const { paso, slot, jobContext, nestingDispatch } = args;
    if (
      slot.modoSeleccion !== 'MOTOR_ELIGE_AUTO' ||
      this.getEleccionMaterialComercial(slot, jobContext, paso) ||
      !nestingDispatch ||
      !['shelf-rollo', 'maxrects-rollo'].includes(nestingDispatch.algorithm) ||
      !['m2', 'm_lineales'].includes(args.unidadConsumo)
    ) {
      return undefined;
    }

    const variantes = await Promise.all(
      this.getSlotCandidatoVarianteIds(slot).map((varianteId) =>
        this.cargarVariantePorId(args.tenantId, varianteId),
      ),
    );
    const filtroCampo = slot.criterioFiltroCampo ?? '';
    const filtroValor = filtroCampo
      ? (jobContext as Record<string, unknown>)[filtroCampo]
      : undefined;
    const bocaMm = Number(paso.maquina?.anchoUtil ?? 0);
    const opciones = variantes
      .filter((variante): variante is NonNullable<typeof variante> => {
        if (!variante) return false;
        if (filtroCampo && filtroValor != null && filtroValor !== '') {
          return (
            textoPrimitivo(variante.atributosVarianteJson?.[filtroCampo]) ===
            textoPrimitivo(filtroValor)
          );
        }
        return true;
      })
      .flatMap((variante) => {
        const anchoMm = getRolloAnchoMm(variante.atributosVarianteJson);
        const precioReferencia = Number(variante.precioReferencia);
        const precioUnitario = precioMaterialPorUnidadDeConsumo(
          precioReferencia,
          variante.unidadStock,
          args.unidadConsumo,
          variante.atributosVarianteJson,
          variante.materiaPrimaTemplateId,
          variante.contextoUnidades,
        );
        if (
          !(anchoMm > 0) ||
          (bocaMm > 0 && anchoMm > bocaMm) ||
          !(precioUnitario > 0)
        ) {
          return [];
        }
        return [
          {
            materialVarianteId: variante.id,
            materialSku: variante.sku,
            contextoUnidadesSnapshot: variante.contextoUnidades,
            materialDisplayName: this.getMaterialDisplayName(variante),
            materiaPrimaId: variante.materiaPrimaId ?? null,
            materiaPrimaNombre: variante.materiaPrimaNombre ?? null,
            materiaPrimaTemplateId: variante.materiaPrimaTemplateId ?? null,
            materiaPrimaTipoTecnico: variante.materiaPrimaTipoTecnico ?? null,
            atributosVarianteJson: variante.atributosVarianteJson ?? null,
            anchoMm,
            unidad: args.unidadConsumo as 'm2' | 'm_lineales',
            precioUnitario,
          },
        ];
      })
      .sort(
        (a, b) =>
          a.anchoMm - b.anchoMm ||
          a.materialVarianteId.localeCompare(b.materialVarianteId),
      );
    return opciones.length > 0 ? opciones : undefined;
  }

  private getEleccionMaterialComercial(
    slot: PasoCargado['slots'][number],
    jobContext: JobContext,
    paso?: PasoCargado,
  ): string | null {
    const ctx = jobContext as Record<string, unknown>;
    const slotMateriales =
      ctx.slotMateriales &&
      typeof ctx.slotMateriales === 'object' &&
      !Array.isArray(ctx.slotMateriales)
        ? (ctx.slotMateriales as Record<string, unknown>)
        : {};
    const scopedSelectionKey = paso
      ? `${paso.configPasoId}_${slot.slotCodigo}`
      : null;
    const scopedKey = paso
      ? `slotMaterial_${paso.configPasoId}_${slot.slotCodigo}`
      : null;
    const legacyKey = `slotMaterial_${slot.slotCodigo}`;
    const value = scopedSelectionKey
      ? (slotMateriales[scopedSelectionKey] ?? slotMateriales[scopedKey!])
      : undefined;
    const flatValue = scopedKey ? ctx[scopedKey] : undefined;
    const legacyValue =
      slotMateriales[slot.slotCodigo] ??
      slotMateriales[legacyKey] ??
      ctx[legacyKey];
    const selected = typeof value === 'string' ? value : flatValue;
    const finalSelected = typeof selected === 'string' ? selected : legacyValue;
    return typeof finalSelected === 'string' && finalSelected.trim()
      ? finalSelected.trim()
      : null;
  }

  private errorMaterialRequerido(
    slot: PasoCargado['slots'][number],
    paso: PasoCargado,
    jobContext: JobContext,
  ): ErrorMotor {
    if (resolverFamilia(paso.familiaCodigo)?.slotsRequeridos.find(s => s.codigo === slot.slotCodigo)?.seleccionTubosLed) {
      return {
        codigo: 'tubos_led_sin_distribucion', severidad: 'ERROR', rutaPasoId: paso.rutaPasoId,
        rutaPasoOrden: paso.rutaPasoOrden, familiaCodigo: paso.familiaCodigo,
        mensaje: 'No hay tubos LED seleccionados que entren y cubran el interior con la separación configurada.',
        sugerencia: 'Revisá los candidatos de este paso, largo, tensión de 220 V, precio, separación y holgura de montaje.',
      };
    }
    const diagnostico = derivacionesDelJobContext(jobContext)[paso.configPasoId]?.diagnostico;
    if (diagnostico && resolverFamilia(paso.familiaCodigo)?.slotsRequeridos.find(s => s.codigo === slot.slotCodigo)?.dimensionamientoFuenteTira) {
      return { ...diagnostico, severidad: 'ERROR', rutaPasoId: paso.rutaPasoId, rutaPasoOrden: paso.rutaPasoOrden, familiaCodigo: paso.familiaCodigo };
    }
    const candidatoVarianteIds = this.getSlotCandidatoVarianteIds(slot);
    const eleccion = this.getEleccionMaterialComercial(slot, jobContext, paso);
    const slotLabel = slot.slotCodigo.replace(/_/g, ' ');
    const base = {
      severidad: 'ERROR' as const,
      rutaPasoId: paso.rutaPasoId,
      rutaPasoOrden: paso.rutaPasoOrden,
      familiaCodigo: paso.familiaCodigo,
      contexto: {
        configPasoId: paso.configPasoId,
        slotCodigo: slot.slotCodigo,
        eleccion: eleccion ?? null,
      },
    };

    if (eleccion && !candidatoVarianteIds.includes(eleccion)) {
      return {
        ...base,
        codigo: 'material_comercial_invalido',
        mensaje: `La selección de material ${slotLabel} no es válida para el paso ${paso.rutaPasoOrden}.`,
        sugerencia:
          'Elegir uno de los materiales candidatos configurados para el paso.',
      };
    }

    if (slot.modoSeleccion === 'HARDCODED') {
      return {
        ...base,
        codigo: 'material_hardcoded_no_disponible',
        mensaje: `El material fijo ${slotLabel} del paso ${paso.rutaPasoOrden} no existe, está inactivo o no tiene precio.`,
        sugerencia:
          'Elegir una variante activa con precio, unidad del precio confirmada y equivalencias configuradas.',
      };
    }

    if (slot.modoSeleccion === 'MOTOR_ELIGE_AUTO') {
      return {
        ...base,
        codigo: 'material_auto_no_resoluble',
        mensaje: `El motor no encontró un material activo y con precio para ${slotLabel} en el paso ${paso.rutaPasoOrden}.`,
        sugerencia:
          'Revisar precios, unidad del precio y equivalencias en la ficha de los materiales candidatos.',
      };
    }

    return {
      ...base,
      codigo: 'material_comercial_requerido',
      mensaje: eleccion
        ? `El material ${slotLabel} seleccionado necesita un precio y su unidad confirmada en la ficha de materiales.`
        : `El paso ${paso.rutaPasoOrden} requiere elegir el material ${slotLabel}.`,
      sugerencia:
        'Seleccionar un material y confirmar la unidad del precio y su equivalencia en la ficha.',
    };
  }

  /** Carga una variante de materia prima por ID (helper para resolución de materiales). */
  private async cargarVariantePorId(
    tenantId: string,
    variantId: string,
  ): Promise<{
    id: string;
    sku: string;
    nombreVariante?: string | null;
    materiaPrimaId?: string | null;
    materiaPrimaNombre?: string | null;
    canonicalMaterialKey?: string | null;
    materiaPrimaTemplateId?: string | null;
    materiaPrimaTipoTecnico?: string | null;
    precioReferencia: number | null;
    anchoMm?: number;
    /** Base del precio: unidad de consumo. El nombre del campo es legado. */
    unidadStock?: string | null;
    contextoUnidades?: MaterialUnitContext;
    /** Formato del sustrato (SUSTRATO_ROLLO_FLEXIBLE, _HOJA, _RIGIDO…) para
     *  rutear rollo vs pliego/placa sin sniffing de atributos. */
    subfamilia?: string | null;
    /** G-M7: necesario para correr nesting con cada candidato. */
    atributosVarianteJson?: Record<string, unknown> | null;
  } | null> {
    // Scope obligatorio por tenant: la variante debe pertenecer al tenant.
    let v = await this.prisma.materiaPrimaVariante.findFirst({
      where: {
        id: variantId,
        tenantId,
        activo: true,
        precioReferencia: { gt: 0 },
        materiaPrima: { activo: true },
      },
      include: {
        materiaPrima: {
          select: {
            nombre: true,
            id: true,
            canonicalMaterialKey: true,
            activo: true,
            unidadStock: true,
            unidadUso: true,
            unidadCompra: true,
            subfamilia: true,
            templateId: true,
            tipoTecnico: true,
          },
        },
      },
    });
    if (!v) return null;
    const derivado = await precioPapelCortado(
      this.prisma,
      tenantId,
      v.atributosVarianteJson as Record<string, unknown>,
    );
    if (derivado === null) return null;
    if (derivado)
      v = {
        ...v,
        precioReferencia: new Prisma.Decimal(derivado.precio),
        moneda: derivado.moneda,
        unidadPrecio: 'HOJA',
        unidadUso: 'HOJA',
        unidadStock: 'HOJA',
        unidadCompra: 'HOJA',
      };
    if (precioMaterialEnMonedaCotizacion(v) == null) return null;
    const attrs = v.atributosVarianteJson as Record<string, unknown> | null;
    return {
      id: v.id,
      sku: v.sku,
      nombreVariante: v.nombreVariante,
      materiaPrimaId: v.materiaPrima?.id ?? null,
      materiaPrimaNombre: v.materiaPrima?.nombre ?? null,
      canonicalMaterialKey: v.materiaPrima?.canonicalMaterialKey ?? null,
      materiaPrimaTemplateId: v.materiaPrima?.templateId ?? null,
      materiaPrimaTipoTecnico: v.materiaPrima?.tipoTecnico ?? null,
      precioReferencia: precioMaterialEnMonedaCotizacion(v),
      anchoMm: typeof attrs?.anchoMm === 'number' ? attrs.anchoMm : undefined,
      // Variante puede tener override; sino hereda de la materia prima padre.
      unidadStock: materialPriceContext(v).unidadUso,
      contextoUnidades: materialPriceContext(v),
      // Formato del sustrato (rollo/hoja/rígido) para el ruteo de nesting.
      subfamilia: v.materiaPrima?.subfamilia ?? null,
      atributosVarianteJson: attrs,
    };
  }

  /**
   * Carga la MP propia de un candidato de pliego (origen de costo
   * 'por_candidato') en el shape que espera el dispatcher para el score.
   */
  private async cargarPrintSheetMaterial(
    tenantId: string,
    varianteId: string,
  ): Promise<PrintSheetCandidateMaterial | null> {
    const variante = await this.cargarVariantePorId(tenantId, varianteId);
    if (!variante) return null;
    const attrs = variante.atributosVarianteJson ?? {};
    const leerMm = (...values: unknown[]) => {
      for (const value of values) {
        const n = Number(value);
        if (Number.isFinite(n) && n > 0) return n;
      }
      return null;
    };
    return {
      varianteId: variante.id,
      sku: variante.sku,
      nombre: this.getMaterialDisplayName(variante),
      precioReferencia: variante.precioReferencia,
      anchoMm: leerMm(attrs.anchoMm, attrs.widthMm),
      altoMm: leerMm(attrs.largoMm, attrs.altoMm, attrs.heightMm),
    };
  }

  private getMaterialDisplayName(material: {
    sku: string;
    nombreVariante?: string | null;
    materiaPrimaNombre?: string | null;
  }) {
    return (
      material.nombreVariante?.trim() ||
      material.materiaPrimaNombre?.trim() ||
      material.sku
    );
  }

  private getConsumibleMaterialDisplayName(
    channel: ConsumableChannel,
    material: {
      sku: string;
      nombreVariante?: string | null;
      materiaPrimaNombre?: string | null;
    },
  ) {
    const channelLabel =
      MODO_COLOR_LABELS[channel.toUpperCase()] ??
      channel.charAt(0).toUpperCase() + channel.slice(1);
    return `${channelLabel} · ${this.getMaterialDisplayName(material)}`;
  }

  /** Calcula m² totales desde la lista de piezas del JobContext (para fórmula por_m2). */
  private calcularM2DesdePiezas(jobContext: JobContext): number {
    if (!jobContext.piezas || jobContext.piezas.length === 0) return 0;
    return jobContext.piezas.reduce((acc, p) => {
      const m2Pieza = (p.anchoMm * p.altoMm) / 1_000_000;
      return acc + m2Pieza * p.cantidad;
    }, 0);
  }

  private calcularM2DesdePliegosImpresos(jobContext: JobContext): number {
    const ctx = jobContext as Record<string, unknown>;
    const pliegos = Number(ctx.pliegos_impresos ?? ctx.pliegos_calculados ?? 0);
    const anchoMm = Number(ctx.pliego_impresion_ancho_mm ?? 0);
    const altoMm = Number(ctx.pliego_impresion_alto_mm ?? 0);
    if (
      !Number.isFinite(pliegos) ||
      pliegos <= 0 ||
      !Number.isFinite(anchoMm) ||
      anchoMm <= 0 ||
      !Number.isFinite(altoMm) ||
      altoMm <= 0
    ) {
      return 0;
    }
    return (pliegos * anchoMm * altoMm) / 1_000_000;
  }

  private esPlotterCorteSobreHojas(
    paso: PasoCargado,
    material: {
      subfamilia?: string | null;
      materiaPrimaTemplateId?: string | null;
      materiaPrimaTipoTecnico?: string | null;
      unidadStock?: string | null;
      contextoUnidades?: MaterialUnitContext;
      atributosVarianteJson?: Record<string, unknown> | null;
    } | null,
    jobContext: JobContext,
  ): boolean {
    // Corte sobre rollo (estrategia declarada): el formato lo dice el material
    // del slot, no el perfil. Hoja/placa → HOJAS; rollo → rollo. Sin material
    // (heredado): si la cadena imprimió PLIEGOS, el plotter trabaja pliego a
    // pliego (la medida es el pliego, no la pieza suelta).
    if (estrategiaNestingDeFamilia(paso.familiaCodigo) !== 'corte_rollo') {
      return false;
    }
    if (esCorteSobreHojas(material)) return true;
    return !material && hayPliegosImpresosHeredados(jobContext);
  }

  /** Metros lineales desde la lista de piezas (para fórmula por_metro_lineal). */
  private calcularMetrosLinealesDesdePiezas(jobContext: JobContext): number {
    if (!jobContext.piezas || jobContext.piezas.length === 0) return 0;
    return jobContext.piezas.reduce((acc, p) => {
      const largoMtsPieza = p.altoMm / 1000;
      return acc + largoMtsPieza * p.cantidad;
    }, 0);
  }

  /**
   * F.2.8 — Ejecuta las validaciones declaradas por la familia (D.7 Tipo B + C).
   *
   * Cada familia puede declarar validaciones tipadas:
   *  - REQUIRES_INPUT: chequea que un campo del JobContext exista y no sea null
   *  - COMPARE: compara dos valores (jobContext vs maquina/material/etc.)
   *  - IN_RANGE: chequea que un valor esté entre min y max
   *  - ONE_OF: chequea que un valor pertenezca a una lista
   *  - EXISTS_OUTPUT: chequea que un output canónico haya sido escrito por algún paso anterior
   *
   * Devuelve array de errores. Si hay al menos 1, el paso falla.
   * Acumula TODOS los errores del mismo paso (multi-error híbrido).
   */
  private ejecutarValidaciones(
    familia: DefinicionFamiliaResuelta,
    paso: PasoCargado,
    jobContext: JobContext,
    outputsAcumulados: Set<string> = new Set(),
  ): ErrorMotor[] {
    const errores: ErrorMotor[] = [];
    if (!familia.validaciones || familia.validaciones.length === 0) {
      return errores;
    }

    const ctx = jobContext as unknown as Record<string, unknown>;

    for (const v of familia.validaciones) {
      let cumple = true;
      let contextoError: Record<string, unknown> = {};

      if (v.tipo === 'REQUIRES_INPUT') {
        const valor = ctx[v.campo];
        cumple = valor !== undefined && valor !== null && valor !== '';
        // Una estimación de placas declara el total a imprimir sin inventar
        // piezas ni un layout. El dispatcher valida luego el formato finito.
        if (v.campo === 'piezas' && paso.familiaCodigo === 'impresion_por_area' &&
          jobContext.modoCotizacionVectorial === 'placas') {
          const placas = Number(jobContext.placasVectorialesManuales);
          cumple = Number.isSafeInteger(placas) && placas > 0;
        }
        contextoError = { campo: v.campo, valor };
      } else if (v.tipo === 'COMPARE') {
        const a = Number(ctx[v.campoJobContext] ?? NaN);
        let b: number = NaN;
        if (v.fuenteB === 'JOBCONTEXT') {
          b = Number(ctx[v.campoB] ?? NaN);
        } else if (v.fuenteB === 'MAQUINA') {
          const params = paso.maquina?.parametrosTecnicosJson as
            | Record<string, unknown>
            | undefined;
          b = Number(params?.[v.campoB] ?? NaN);
        } else if (v.fuenteB === 'MATERIAL' && v.slotMaterial) {
          const slot = paso.slots.find((s) => s.slotCodigo === v.slotMaterial);
          const attrs = slot?.materialVariante?.atributosVarianteJson as
            | Record<string, unknown>
            | undefined;
          b = Number(attrs?.[v.campoB] ?? NaN);
        } else if (v.fuenteB === 'CONFIG_PASO') {
          const params = paso.paramsPasoJson as
            | Record<string, unknown>
            | undefined;
          b = Number(params?.[v.campoB] ?? NaN);
        }
        // Si falta uno de los datos, NO se valida (skip silencioso).
        // Validar requiere ambos lados definidos.
        if (Number.isNaN(a) || Number.isNaN(b)) {
          cumple = true;
        } else {
          switch (v.operador) {
            case '<=':
              cumple = a <= b;
              break;
            case '>=':
              cumple = a >= b;
              break;
            case '==':
              cumple = a === b;
              break;
            case '!=':
              cumple = a !== b;
              break;
            case '<':
              cumple = a < b;
              break;
            case '>':
              cumple = a > b;
              break;
          }
        }
        contextoError = {
          jc: { [v.campoJobContext]: a },
          valorB: b,
          operador: v.operador,
        };
      } else if (v.tipo === 'IN_RANGE') {
        const valor = Number(ctx[v.campo] ?? NaN);
        cumple =
          !Number.isNaN(valor) &&
          (v.min == null || valor >= v.min) &&
          (v.max == null || valor <= v.max);
        contextoError = { campo: v.campo, valor, min: v.min, max: v.max };
      } else if (v.tipo === 'ONE_OF') {
        const rawValor = ctx[v.campo];
        const valor =
          typeof rawValor === 'string' ||
          typeof rawValor === 'number' ||
          typeof rawValor === 'boolean'
            ? String(rawValor)
            : '';
        cumple = v.valoresPermitidos.includes(valor);
        contextoError = {
          campo: v.campo,
          valor,
          valoresPermitidos: v.valoresPermitidos,
        };
      } else if (v.tipo === 'EXISTS_OUTPUT') {
        // G-M2 / G-M4 — Chequear que el output canónico haya sido publicado
        // por algún paso anterior (registrado en outputsAcumulados).
        cumple = outputsAcumulados.has(v.outputCanonico);
        contextoError = {
          outputCanonico: v.outputCanonico,
          outputsDisponibles: Array.from(outputsAcumulados),
        };
      }

      if (!cumple) {
        const mensaje = this.interpolarMensaje(
          v.mensaje,
          contextoError,
          paso,
          jobContext,
        );
        errores.push({
          codigo: v.codigo,
          severidad: 'ERROR',
          mensaje,
          rutaPasoId: paso.rutaPasoId,
          rutaPasoOrden: paso.rutaPasoOrden,
          familiaCodigo: paso.familiaCodigo,
          contexto: contextoError,
        });
      }
    }
    return errores;
  }

  /** Interpola placeholders {jc.campo}, {maq.campo}, etc. en mensajes de error. */
  private interpolarMensaje(
    template: string,
    contexto: Record<string, unknown>,
    paso: PasoCargado,
    jobContext: JobContext,
  ): string {
    return template.replace(
      /\{(jc|maq|mat)\.(\w+)\}/g,
      (_match, fuente: string, campo: string) => {
        if (fuente === 'jc') {
          return this.valueToMessage(
            (jobContext as Record<string, unknown>)[campo],
          );
        }
        if (fuente === 'maq') {
          const params = paso.maquina?.parametrosTecnicosJson as
            | Record<string, unknown>
            | undefined;
          return this.valueToMessage(params?.[campo]);
        }
        if (fuente === 'mat') {
          // Buscar en cualquier slot
          for (const s of paso.slots) {
            const attrs = s.materialVariante?.atributosVarianteJson as
              | Record<string, unknown>
              | undefined;
            if (attrs && attrs[campo] !== undefined)
              return this.valueToMessage(attrs[campo]);
          }
        }
        return this.valueToMessage(contexto[campo]);
      },
    );
  }

  /**
   * F.2.3 — Resuelve la CANTIDAD a producir según el mecanismo declarado.
   *
   * 4 mecanismos de D.3:
   *  - DIRECT_FROM_JOBCONTEXT: lee directo `jobContext.cantidad` (default)
   *  - HEREDAR_DEL_OUTPUT_CANONICO: lee output canónico de paso anterior
   *    (config: { campoOutput: 'pliegos_calculados' })
   *  - CALCULADO_POR_PASO: el paso ejecuta cálculo propio (típicamente
   *    nesting). MVP: usa m² total de las piezas para impresion_por_area
   *  - CONVERSION: aplica fórmula a otro valor
   *    (config: { piezasPorCaja: 100 } → ceil(cantidad / piezasPorCaja))
   */
  private resolverCantidad(
    paso: PasoCargado,
    jobContext: JobContext,
    nestingDispatch: NestingDispatchResult | null = null,
    materialResuelto: {
      atributosVarianteJson?: Record<string, unknown> | null;
      subfamilia?: string | null;
    } | null = null,
  ): number {
    const mecanismo = paso.mecanismoCantidad ?? 'DIRECT_FROM_JOBCONTEXT';

    if (mecanismo === 'DIRECT_FROM_JOBCONTEXT') {
      return Number(jobContext.cantidad ?? 0);
    }

    if (mecanismo === 'HEREDAR_DEL_OUTPUT_CANONICO') {
      // G-M2: lee el output canónico publicado por un paso anterior. La key
      // se determina por:
      //  0) B.3.3 — `config.origen { rutaPasoId, capacidad }`: herencia
      //     EXPLÍCITA, el que modela señala el paso. Manda sobre todo.
      //  1) `mecanismoCantidadConfigJson.campoOutput` (override explícito).
      //  2) Default por familia (mapeo abajo).
      const config = (paso.mecanismoCantidadConfigJson ?? {}) as Record<
        string,
        unknown
      >;
      const heredadoExplicito = resolverHerenciaExplicita(
        config,
        jobContext as Record<string, unknown>,
      );
      if (heredadoExplicito !== null) return heredadoExplicito;
      // Si había origen señalado pero no publicó (paso salteado o aún no
      // ejecutado), cae al camino legacy — mismo comportamiento histórico.
      const campoExplicito =
        typeof config.campoOutput === 'string' ? config.campoOutput : null;
      const campo =
        campoExplicito ?? defaultOutputParaHeredar(paso.familiaCodigo);
      if (campo) {
        const v = (jobContext as Record<string, unknown>)[campo];
        if (typeof v === 'number' && Number.isFinite(v) && v > 0) return v;
      }
      // Fallback histórico: si el output no fue publicado, cae a cantidad
      // directa para no romper cotizaciones donde pre_prensa todavía no
      // escribe outputs (G-M1 sin look-ahead).
      return Number(jobContext.cantidad ?? 0);
    }

    if (mecanismo === 'CALCULADO_POR_PASO') {
      // FRONTERA-PRIMITIVA: las ramas por familia de este bloque
      // (modificacion_pre, colocacion_ojales, área/plotter) son los cálculos
      // propios de cada primitiva de geometría — Tipo B.
      // G-M1: si el dispatcher devolvió nesting, usar la cantidad calculada
      // con desperdicio real (m_lineales para shelf-rollo, pliegos para grid).
      if (nestingDispatch) {
        return nestingDispatch.cantidadCalculada;
      }
      // Cantidad propia del oficio, declarada por la ficha
      // (`primitivas.cantidadPropia`) y resuelta por el catálogo de
      // primitivas. [P1: era la rama modificacion_pre]
      const codigoCantidadPropia = primitivasDeFamilia(
        paso.familiaCodigo,
      )?.cantidadPropia;
      if (codigoCantidadPropia) {
        const primitiva = REGISTRO_CANTIDAD_PROPIA[codigoCantidadPropia];
        if (primitiva) {
          return primitiva(paso, jobContext, {
            paramsEfectivos: (p, jc) => this.paramsEfectivosDelPaso(p, jc),
          });
        }
      }
      // Derivador geométrico — la cantidad del paso es la magnitud principal
      // del resultado cacheado (ml de perfil, módulos LED, ojales). Se derivó
      // UNA vez en ejecutarPaso; si no pudo (null), 0 — el guard del bucle ya
      // corta con el diagnóstico de la familia.
      const derivadorDecl = resolverFamilia(paso.familiaCodigo)?.derivador;
      if (derivadorDecl) {
        const derivacion =
          derivacionesDelJobContext(jobContext)[paso.configPasoId];
        return derivacion?.magnitudes[derivadorDecl.magnitudPrincipal] ?? 0;
      }
      // Fallback histórico DECLARADO (`fallbackSinLayout: 'm2_crudos'`):
      // m² crudos de las piezas (sin desperdicio) cuando el dispatcher no
      // dio layout. [Tanda A: era un if con los dos nombres]
      if (fallbackSinLayoutDeFamilia(paso.familiaCodigo) === 'm2_crudos') {
        if (this.esPlotterCorteSobreHojas(paso, materialResuelto, jobContext)) {
          const m2Pliegos = this.calcularM2DesdePliegosImpresos(jobContext);
          if (m2Pliegos > 0) return m2Pliegos;
        }
        return this.calcularM2DesdePiezas(jobContext);
      }
      return Number(jobContext.cantidad ?? 0);
    }

    if (mecanismo === 'CONVERSION') {
      const config = (paso.mecanismoCantidadConfigJson ?? {}) as Record<
        string,
        unknown
      >;
      const params = (paso.paramsPasoJson ?? {}) as Record<string, unknown>;
      const cantidadBase = Number(jobContext.cantidad ?? 0);
      const capacidad = this.resolverCapacidadConversion(
        config,
        params,
        materialResuelto,
      );
      if (capacidad > 0) {
        return Math.ceil(cantidadBase / capacidad);
      }
      return cantidadBase;
    }

    return Number(jobContext.cantidad ?? 0);
  }

  /**
   * Cantidades de slots que se DERIVAN de la geometría, no de la fórmula
   * configurada — declaradas por la familia en su `SlotDeclarado`
   * (docs/derivadores-geometricos-diseno.md §4.1):
   *  - `cantidadFija`: el slot consume N por trabajo (la fuente LED: 1).
   *  - `magnitudDerivada`: el slot consume esa magnitud del derivador del
   *    paso (cable = cableMl, anclajes = anclajes, perfil = mlTotal). Si el
   *    derivador además publica un despiece bajo el CÓDIGO del slot y la
   *    variante declara `largoBarra` (m), se cobran unidades ENTERAS con
   *    packing 1D (el sobrante se paga igual, como en la ferretería).
   * Devuelve null para cualquier otro slot → sigue el camino normal.
   */
  private cantidadSlotDerivada(
    paso: PasoCargado,
    slot: PasoCargado['slots'][number],
    jobContext: JobContext,
    materialResuelto?: {
      atributosVarianteJson?: Record<string, unknown> | null;
      unidadStock?: string | null;
      contextoUnidades?: MaterialUnitContext;
    } | null,
  ): number | null {
    // Regla 2 del ejercicio (carteleria-pasos-revision.md §8): la magnitud
    // derivada es el DEFAULT del slot, no un candado. Si el modelador
    // configuró su propia regla (base × factor: "3 anclajes por m²"), gana
    // su configuración y se sigue el camino normal. Genérico: sin nombres
    // de familia ni de slot.
    const familia = resolverFamilia(paso.familiaCodigo);
    const decl = familia?.slotsRequeridos.find(
      (s) => s.codigo === slot.slotCodigo,
    );
    if (!decl) return null;
    if (decl.seleccionTubosLed) {
      const cantidad = derivacionesDelJobContext(jobContext)[paso.configPasoId]?.magnitudes.tubos;
      if (!cantidad || !materialResuelto) return Number.NaN;
      const conversion = materialUnitConversion(materialResuelto.contextoUnidades ?? {
        unidadStock: materialResuelto.unidadStock ?? 'unidad', unidadCompra: 'unidad', atributos: materialResuelto.atributosVarianteJson ?? {},
      }, 'unidad', unidadEfectivaDeFormula(slot.formula, materialResuelto.unidadStock));
      return conversion.ok ? cantidad * conversion.factor : Number.NaN;
    }
    if (decl.dimensionamientoFuenteTira) {
      const cantidad = derivacionesDelJobContext(jobContext)[paso.configPasoId]?.magnitudes.fuentes;
      if (!cantidad || !materialResuelto) return Number.NaN;
      const conversion = materialUnitConversion(materialResuelto.contextoUnidades ?? {
        unidadStock: materialResuelto.unidadStock ?? 'unidad',
        unidadCompra: 'unidad',
        atributos: materialResuelto.atributosVarianteJson ?? {},
      }, 'unidad', unidadEfectivaDeFormula(slot.formula, materialResuelto.unidadStock));
      return conversion.ok ? cantidad * conversion.factor : Number.NaN;
    }
    if (slot.cantidadBase && !decl.cantidadDerivadaObligatoria) return null;
    if (decl.cantidadFija !== undefined) {
      // `cantidadFija` es POR CARTEL, no por trabajo: dos backlights llevan
      // dos fuentes (cada uno la suya, elegida por SUS watts), no una.
      const unidades = Math.max(
        1,
        Math.round(Number(jobContext.cantidad) || 1),
      );
      return decl.cantidadFija * unidades;
    }
    if (!decl.magnitudDerivada) return null;

    const derivacion =
      derivacionesDelJobContext(jobContext)[paso.configPasoId] ?? null;
    // Sin derivación no hay geometría: 0 — el guard del bucle ya corta con
    // el diagnóstico declarado, nada se cobra en silencio.
    if (!derivacion || derivacion.diagnostico) return 0;

    const despiece = derivacion.despieces?.[slot.slotCodigo];
    if (despiece && despiece.length > 0) {
      const attrs = materialResuelto?.atributosVarianteJson ?? {};
      const largoBarraMm = Number(String(attrs.largoBarra ?? 0).replace(',', '.')) * 1000;
      if (largoBarraMm > 0) {
        const barras = calcularBarrasNecesarias(despiece, largoBarraMm);
        if (!barras) return Number.NaN; // El derivador explica el tramo imposible.
        const unidadConsumo = unidadEfectivaDeFormula(slot.formula, materialResuelto?.unidadStock);
        const conversion = materialUnitConversion(materialResuelto?.contextoUnidades ?? {
          unidadStock: materialResuelto?.unidadStock ?? 'unidad',
          unidadCompra: 'unidad',
          templateId: 'perfil_estructural_v1', atributos: attrs,
        }, 'unidad', unidadConsumo);
        // El packing cuenta barras; el resultado debe expresarse en la unidad declarada.
        return conversion.ok ? barras.barras * conversion.factor : Number.NaN;
      }
      if (decl.formulaForzada === 'por_unidad_productiva') {
        // Sin largoBarra el consumo sigue la fórmula normal (los ml YA son
        // la cantidad del paso) — mismo camino que antes del despiece.
        return null;
      }
    }
    return derivacion.magnitudes[decl.magnitudDerivada] ?? 0;
  }

  private resolverCantidadSlotPorBase(
    slot: SlotCargado,
    paso: PasoCargado,
    jobContext: JobContext,
    nestingDispatch: NestingDispatchResult | null,
    materialResuelto: {
      atributosVarianteJson?: Record<string, unknown> | null;
    } | null,
  ): number | null {
    if (!slot.cantidadBase) return null;

    let base = 0;
    if (slot.cantidadBase === 'cantidad_pedida') {
      base = Number(jobContext.cantidad ?? 0);
    } else if (slot.cantidadBase === 'cantidad_efectiva_paso') {
      base = this.resolverCantidad(
        paso,
        jobContext,
        nestingDispatch,
        materialResuelto,
      );
    } else if (slot.cantidadBase === 'pliegos_impresos') {
      base = Number(
        jobContext.pliegos_impresos ?? jobContext.pliegos_calculados ?? 0,
      );
    } else if (slot.cantidadBase === 'talonario_pilas') {
      // Pilas del talonario grouping: publicadas por pre_prensa como output
      // canónico; fallback al dispatch del propio paso si lo tuviera.
      base = Number(
        (jobContext as Record<string, unknown>).talonario_pilas ??
          nestingDispatch?.talonarioGrouping?.pilas ??
          0,
      );
    } else if (slot.cantidadBase === 'perimetro_piezas_m') {
      // Perímetro total de las piezas VISIBLES del trabajo, en metros — la
      // base natural de grampas, ojales manuales, burletes y cintas de borde
      // ("una grampa cada 5 cm" = factor 20). Cae a recalcular desde las
      // piezas si el override no viajó.
      const ctx = jobContext as Record<string, unknown>;
      const override = Number(ctx.piezaPerimetroTotalM ?? 0);
      base =
        override > 0
          ? override
          : (jobContext.piezasVisibles ?? jobContext.piezas ?? []).reduce(
              (acc, p) =>
                acc +
                ((2 * (Number(p.anchoMm) + Number(p.altoMm))) / 1000) *
                  (Number(p.cantidad) || 1),
              0,
            );
    } else {
      return null;
    }

    const factor = Number(slot.cantidadFactor ?? 1);
    return Math.max(0, base) * (Number.isFinite(factor) ? factor : 1);
  }

  private resolverCapacidadConversion(
    config: Record<string, unknown>,
    params: Record<string, unknown>,
    materialResuelto: {
      atributosVarianteJson?: Record<string, unknown> | null;
    } | null,
  ): number {
    const attrs = materialResuelto?.atributosVarianteJson ?? {};
    const candidatos = [
      config.piezasPorCaja,
      config.talonariosPorCaja,
      config.capacidadUnidades,
      config.unidadesPorCaja,
      params.piezasPorCaja,
      params.talonariosPorCaja,
      params.capacidadUnidades,
      params.unidadesPorCaja,
      attrs.capacidadUnidades,
      attrs.piezasPorCaja,
      attrs.talonariosPorCaja,
      attrs.unidadesPorCaja,
    ];

    for (const candidato of candidatos) {
      const capacidad = Number(candidato);
      if (Number.isFinite(capacidad) && capacidad > 0) {
        return capacidad;
      }
    }

    return 0;
  }

  private resolverCantidadProductividadPropia(
    paso: PasoCargado,
    jobContext: JobContext,
    nestingDispatch: NestingDispatchResult | null = null,
    materialResuelto: {
      atributosVarianteJson?: Record<string, unknown> | null;
    } | null = null,
  ): number {
    const params = (paso.paramsPasoJson ?? {}) as Record<string, unknown>;
    if (paso.modoTiempo === 'T-2' && usaCantidadManual(params)) {
      // Se valida después de resolver la activación. Nunca hereda la medida del ítem.
      return jobContext[cantidadManualKey(paso.configPasoId)] as number;
    }
    const sourceConfigurado = usaCantidadManual(params) ? 'cantidad' :
      typeof params.productivityQuantitySource === 'string'
        ? params.productivityQuantitySource
        : '';
    // Si el modelador no eligió magnitud, la familia puede declarar la suya:
    // montaje cuenta piezas a pegar, no las placas que consumió el nesting.
    // 'cantidad' es lo que queda escrito cuando no se eligió nada, así que
    // cuenta como sin elegir. [Etapa A: era un if por familia cuyo cuerpo ya
    // existía idéntico en la rama genérica de abajo]
    const magnitudDefaultFamilia = magnitudTiempoDefaultDeFamilia(
      paso.familiaCodigo,
    );
    const source =
      magnitudDefaultFamilia &&
      (!sourceConfigurado || sourceConfigurado === 'cantidad')
        ? magnitudDefaultFamilia
        : sourceConfigurado;

    // Si el paso decora una personalización y su productividad es por área, la
    // magnitud es el área de esa personalización (film DTF), no las piezas
    // globales del producto. Ver docs/personalizaciones-diseno.md
    const areaPersonalizacion = this.areaPersonalizacionM2(paso, jobContext);
    if (
      areaPersonalizacion !== null &&
      (source === 'area_piezas_m2' || source === 'm2_instalados')
    ) {
      return areaPersonalizacion;
    }

    if (!source || source === 'cantidad') {
      return this.resolverCantidad(
        paso,
        jobContext,
        nestingDispatch,
        materialResuelto,
      );
    }

    if (source === 'cantidad_montaje') {
      return (
        this.numeroPositivo(
          this.resolverCantidadMontajeParaTiempo(paso, jobContext),
        ) ??
        this.resolverCantidad(
          paso,
          jobContext,
          nestingDispatch,
          materialResuelto,
        )
      );
    }

    if (source === 'area_piezas_m2') {
      return (
        this.numeroPositivo(jobContext.piezaAreaTotalM2) ??
        this.numeroPositivo(this.calcularM2DesdePiezas(jobContext)) ??
        this.numeroPositivo(jobContext.m2_instalados) ??
        this.resolverCantidad(
          paso,
          jobContext,
          nestingDispatch,
          materialResuelto,
        )
      );
    }

    if (source === 'm2_instalados') {
      return (
        this.numeroPositivo(jobContext.m2_instalados) ??
        this.numeroPositivo(jobContext.piezaAreaTotalM2) ??
        this.numeroPositivo(this.calcularM2DesdePiezas(jobContext)) ??
        this.resolverCantidad(
          paso,
          jobContext,
          nestingDispatch,
          materialResuelto,
        )
      );
    }

    if (source === 'metros_lineales') {
      return (
        this.numeroPositivo(jobContext.metrosLineales) ??
        this.numeroPositivo(jobContext.metroLineal) ??
        this.numeroPositivo(jobContext.ml) ??
        this.numeroPositivo(jobContext.cantidadComercial) ??
        this.numeroPositivo(jobContext.cantidadComercialPricing) ??
        this.resolverCantidad(
          paso,
          jobContext,
          nestingDispatch,
          materialResuelto,
        )
      );
    }

    if (source === 'perimetro_piezas_m') {
      return (
        this.numeroPositivo(jobContext.piezaPerimetroTotalM) ??
        this.numeroPositivo(calcularPerimetroPiezasM(jobContext)) ??
        this.resolverCantidad(
          paso,
          jobContext,
          nestingDispatch,
          materialResuelto,
        )
      );
    }

    if (source === 'uniones_vectoriales') {
      const cantidadUniones = Number(jobContext.unionesVectoriales ?? 0);
      return Number.isFinite(cantidadUniones) && cantidadUniones >= 0
        ? cantidadUniones
        : 0;
    }

    // Magnitud DERIVADA como driver del tiempo (`derivada:<magnitud>`): el
    // corte de hierros se mide por CORTES del despiece, no por ml — la
    // familia declara qué magnitudes ofrece (`derivador.magnitudesTiempo`)
    // y el valor sale de la derivación cacheada del paso. Sin derivación,
    // cae a la cantidad efectiva (el guard ya cortó con diagnóstico).
    if (source.startsWith('derivada:')) {
      const magnitud = source.slice('derivada:'.length);
      const derivacion =
        derivacionesDelJobContext(jobContext)[paso.configPasoId];
      return (
        this.numeroPositivo(derivacion?.magnitudes[magnitud]) ??
        this.resolverCantidad(
          paso,
          jobContext,
          nestingDispatch,
          materialResuelto,
        )
      );
    }

    // [F3 efectos] El paso que EXIGE material extra suele cobrarse por el
    // borde que trabaja: el tensado corre por los 4 lados, un bolsillo sólo
    // por dos. Se mide sobre la medida VISIBLE — la costura va por el borde
    // terminado y no crece con la demasía (regla de oro de
    // docs/modificaciones-fisicas-lona-diseno.md). Contra `perimetro_piezas_m`
    // hay dos diferencias que importan: aquélla mide los CUATRO lados siempre,
    // y los mide DESPUÉS de la pre-pasada — o sea sobre la pieza ya agrandada.
    if (source === 'perimetro_lados_efecto') {
      const efecto = leerEfectoDemasia(
        this.paramsEfectivosDelPaso(paso, jobContext),
      );
      return (
        (efecto
          ? this.numeroPositivo(
              calcularMetrosLinealesUnion(jobContext, { lados: efecto.lados }),
            )
          : null) ??
        this.resolverCantidad(
          paso,
          jobContext,
          nestingDispatch,
          materialResuelto,
        )
      );
    }

    // Perímetro VISIBLE completo (los 4 lados) como driver del tiempo, SIN
    // depender de un efecto de demasía. Lo usa el Tensado tras el cleanup: la
    // demasía de la lona pasó al bastidor (efecto POST), y el tensado se cobra
    // por el perímetro que se tensa —la medida terminada—, no por la demasía.
    // docs/efectos-entre-pasos-diseno.md §8.
    if (source === 'perimetro_visible') {
      return (
        this.numeroPositivo(
          calcularMetrosLinealesUnion(jobContext, {
            lados: ['superior', 'inferior', 'izquierdo', 'derecho'],
          }),
        ) ??
        this.resolverCantidad(
          paso,
          jobContext,
          nestingDispatch,
          materialResuelto,
        )
      );
    }

    // Impresión 3D: la magnitud son los GRAMOS de material, no el área ni la
    // caja de la pieza (dos piezas iguales por fuera consumen muy distinto
    // según relleno y paredes). Los gramos por pieza los declara el paso y
    // normalmente el modelador los deja abiertos al comercial, que los saca
    // del slicer. Sin el dato no hay magnitud: cae a la cantidad y el tiempo
    // queda mal, así que el paso debería usar T-4 en ese caso.
    if (source === 'gramos_material') {
      const params = this.paramsEfectivosDelPaso(paso, jobContext);
      const gramosPorPieza = this.numeroPositivo(params.gramosPorPieza);
      const cantidad = this.resolverCantidad(
        paso,
        jobContext,
        nestingDispatch,
        materialResuelto,
      );
      return gramosPorPieza != null ? gramosPorPieza * cantidad : cantidad;
    }

    return this.resolverCantidad(
      paso,
      jobContext,
      nestingDispatch,
      materialResuelto,
    );
  }

  private resolverCantidadMontajeParaTiempo(
    paso: PasoCargado,
    jobContext: JobContext,
  ): number {
    const cantidadComponentes = this.numeroPositivo(
      (jobContext as Record<string, unknown>).cantidadPiezasComponentes,
    );
    if (cantidadComponentes !== null && cantidadComponentes !== undefined) {
      return cantidadComponentes;
    }

    // Consumo y tiempo COMPARTEN la fuente (§8): el override por-slot gana sobre
    // el param del paso, igual que en buildJobContextPiezas.
    const fuente = fuenteMedidaEfectiva(paso) ?? 'piezas_jobcontext';

    if (fuente === 'pliegos_impresos') {
      return (
        this.numeroPositivo(
          (jobContext as Record<string, unknown>).pliegos_impresos,
        ) ??
        this.numeroPositivo(
          (jobContext as Record<string, unknown>).pliegos_calculados,
        ) ??
        0
      );
    }

    const piezas = jobContext.piezas ?? [];
    if (piezas.length > 0) {
      return piezas.reduce((acc, pieza) => acc + pieza.cantidad, 0);
    }

    return Number(jobContext.cantidad ?? 0);
  }

  private calcularTiempoRunPorProductividad(
    cantidadEfectiva: number,
    productividad: number,
    paso: PasoCargado,
    jobContext: JobContext,
    nestingDispatch: NestingDispatchResult | null,
  ): number {
    if (
      !Number.isFinite(cantidadEfectiva) ||
      cantidadEfectiva <= 0 ||
      !Number.isFinite(productividad) ||
      productividad <= 0
    ) {
      return 0;
    }

    const unidad = String(paso.perfil?.productivityUnit ?? '').toUpperCase();
    // factorA4 solo aplica a PPM; se computa lazy para no tocar el resto.
    const factorA4 =
      unidad === 'PPM'
        ? this.factorVelocidadDelPaso(paso, jobContext, nestingDispatch)
        : 1;
    return runMinPorProductividad(
      cantidadEfectiva,
      productividad,
      unidad,
      factorA4,
    );
  }

  /** Despacha el gancho `tiempoRun` declarado al catálogo de primitivas. */
  private runPorPrimitivaTiempo(
    paso: PasoCargado,
    jobContext: JobContext,
  ): number {
    const codigo = primitivasDeFamilia(paso.familiaCodigo)?.tiempoRun;
    const primitiva = codigo ? REGISTRO_TIEMPO_RUN[codigo] : undefined;
    if (!primitiva) return 0;
    return primitiva(paso, jobContext, {
      resolverCantidad: (p, jc) => this.resolverCantidad(p, jc, null),
    });
  }

  /** Despacha el gancho `factorVelocidad` declarado; sin declaración es 1.
   *  [P2: era `factorA4EquivalenteParaImpresionPorHoja`] */
  private factorVelocidadDelPaso(
    paso: PasoCargado,
    jobContext: JobContext,
    nestingDispatch: NestingDispatchResult | null,
  ): number {
    const codigo = primitivasDeFamilia(paso.familiaCodigo)?.factorVelocidad;
    const primitiva = codigo ? REGISTRO_FACTOR_VELOCIDAD[codigo] : undefined;
    return primitiva ? primitiva(paso, jobContext, nestingDispatch) : 1;
  }

  /**
   * G-F2 — Resuelve qué máquina usar cuando el paso tiene candidatas M-2.
   *
   * Prioridad:
   *  1. Override del comercial: `jobContext[\`maquinaSeleccionada_${configPasoId}\`]`
   *     o `jobContext[\`maquinaSeleccionada_${rutaPasoId}\`]` (clave alternativa).
   *     Si contradice el modo de color, manda la candidata declarada para ese
   *     modo: no se puede cotizar B/N en una máquina habilitada sólo para CMYK.
   *  2. Candidata compatible con el modo de color elegido.
   *  3. Candidata `esPreferida = true` (las candidatas vienen ordenadas con
   *     preferidas primero, así que la primera de la lista cumple).
   *  4. Si no hay candidatas: usar la M-1 default (`maquinaM1Id`).
   *
   * Devuelve un nuevo `PasoCargado` con `maquina` (y perfilesDisponibles)
   * apuntando a la M-2 elegida, o el `paso` original si no había candidatas.
   */
  private resolverMaquinaM2(
    paso: PasoCargado,
    jobContext: JobContext,
  ): PasoCargado {
    if (!paso.maquinasCandidatas || paso.maquinasCandidatas.length === 0) {
      return paso; // sin candidatas, mantiene M-1 default
    }

    const ctx = jobContext as unknown as Record<string, unknown>;
    const keyById = `maquinaSeleccionada_${paso.configPasoId}`;
    const keyByPasoId = `maquinaSeleccionada_${paso.rutaPasoId}`;
    const eleccion =
      typeof ctx[keyById] === 'string'
        ? ctx[keyById]
        : typeof ctx[keyByPasoId] === 'string'
          ? ctx[keyByPasoId]
          : null;

    const modoColor = this.resolverModoColorComercial(paso, jobContext);
    const candidatasDelModo = modoColor
      ? paso.maquinasCandidatas.filter((candidata) => {
          const permitidos = (candidata.modoColorAllowedModes ?? [])
            .map((modo) => normalizeModoColor(modo))
            .filter((modo): modo is string => Boolean(modo));
          return permitidos.length === 0 || permitidos.includes(modoColor);
        })
      : paso.maquinasCandidatas;
    // Config histórica sin mapa, o modo eliminado: conservar el fallback
    // anterior en vez de dejar el paso sin máquina.
    const poolCandidatas =
      candidatasDelModo.length > 0
        ? candidatasDelModo
        : paso.maquinasCandidatas;

    const candidatasCompatibles = poolCandidatas.filter(
      (candidata) =>
        this.filtrarPerfilesCompatibles(
          paso.familiaCodigo,
          candidata.perfilesOperativos,
        ).length > 0,
    );

    const candidataElegida = eleccion
      ? poolCandidatas.find(
          (c) => c.maquinaId === eleccion || c.id === eleccion,
        )
      : null;
    let elegida = candidataElegida ? candidataElegida : null;
    if (!elegida) {
      elegida = candidatasCompatibles[0] ?? poolCandidatas[0]; // ya viene ordenada (preferida primero)
    }
    const perfilesCompatibles = this.filtrarPerfilesCompatibles(
      paso.familiaCodigo,
      elegida.perfilesOperativos,
    );
    const perfilesElegibles =
      perfilesCompatibles.length > 0
        ? perfilesCompatibles
        : elegida.perfilesOperativos;
    const perfilDefaultCandidata = perfilesElegibles.find(
      (perfil) => perfil.id === elegida.perfilDefaultId,
    );
    const perfilPreservado = perfilesElegibles.find(
      (perfil) => perfil.id === paso.perfilM1Id,
    );
    const perfilBase =
      perfilDefaultCandidata ?? perfilPreservado ?? perfilesElegibles[0];

    return {
      ...paso,
      maquinaM1Id: elegida.maquinaId,
      maquina: elegida.maquina,
      // El desempate por modo de color viaja con la máquina ACTIVA: cada
      // candidata trae el suyo (sus perfiles son distintos).
      perfilDefaultPorModo: elegida.perfilDefaultPorModo ?? null,
      perfilesDisponibles: perfilesElegibles.map((p) => ({
        id: p.id,
        nombre: p.nombre,
        tipoPerfil: p.tipoPerfil,
        activo: p.activo,
        productivityValue: p.productivityValue,
        productivityUnit: p.productivityUnit,
        setupMin: p.setupMin,
        cleanupMin: p.cleanupMin,
        feedReloadMin: p.feedReloadMin,
        detalleJson: p.detalleJson,
      })),
      // Mantener el perfil modelado cuando sigue disponible en la máquina
      // elegida; si no existe, usar el primer perfil elegible.
      perfil: perfilBase
        ? {
            id: perfilBase.id,
            nombre: perfilBase.nombre,
            tipoPerfil: perfilBase.tipoPerfil,
            productivityValue: perfilBase.productivityValue,
            productivityUnit: perfilBase.productivityUnit,
            setupMin: perfilBase.setupMin,
            cleanupMin: perfilBase.cleanupMin,
            feedReloadMin: perfilBase.feedReloadMin,
            detalleJson: perfilBase.detalleJson,
          }
        : paso.perfil,
      perfilM1Id: perfilBase?.id ?? paso.perfilM1Id,
    };
  }

  private esTipoPerfilCompatibleConFamilia(
    familiaCodigo: string,
    tipoPerfil?: string | null,
  ) {
    // [Etapa A] La compatibilidad la declara la familia (tiposPerfilCompatibles).
    return perfilCompatibleConFamilia(familiaCodigo, tipoPerfil);
  }

  private filtrarPerfilesCompatibles<
    T extends { activo: boolean; tipoPerfil?: string | null },
  >(familiaCodigo: string, perfiles: T[] | undefined | null): T[] {
    return (perfiles ?? []).filter(
      (perfil) =>
        perfil.activo &&
        this.esTipoPerfilCompatibleConFamilia(familiaCodigo, perfil.tipoPerfil),
    );
  }

  /**
   * Nivel de cobertura de tóner del paso: 'borrador' | 'normal' | 'alta'. Espeja
   * `resolverModoColorComercial` — lee la clave por config/paso, el mapa
   * `coberturaPorPaso`, o el global `cobertura`. Ausente → Normal (= consumoBase,
   * cero regresión). Es ORTOGONAL al perfil (no lo toca).
   */
  private resolverCoberturaComercial(
    paso: PasoCargado,
    jobContext: JobContext,
  ): NivelCobertura {
    const ctx = jobContext as Record<string, unknown>;
    const scopedMap =
      ctx.coberturaPorPaso &&
      typeof ctx.coberturaPorPaso === 'object' &&
      !Array.isArray(ctx.coberturaPorPaso)
        ? (ctx.coberturaPorPaso as Record<string, unknown>)
        : {};
    // Default del PASO (láser): lo configura el editor de producto en
    // paramsPasoJson.coberturaDefault. El override del comercial (claves del
    // jobContext) gana; sin nada, Normal. Ver cobertura-toner-por-nivel-diseno.md.
    const params =
      paso.paramsPasoJson &&
      typeof paso.paramsPasoJson === 'object' &&
      !Array.isArray(paso.paramsPasoJson)
        ? (paso.paramsPasoJson as Record<string, unknown>)
        : {};
    const crudo =
      ctx[`cobertura_${paso.configPasoId}`] ??
      ctx[`cobertura_${paso.rutaPasoId}`] ??
      scopedMap[paso.configPasoId] ??
      scopedMap[paso.rutaPasoId] ??
      ctx.cobertura ??
      params.coberturaDefault;
    return normalizarNivelCobertura(crudo);
  }

  private resolverModoColorComercial(
    paso: PasoCargado,
    jobContext: JobContext,
  ) {
    const ctx = jobContext as Record<string, unknown>;
    const scopedByConfig = ctx[`modoColor_${paso.configPasoId}`];
    const scopedByPaso = ctx[`modoColor_${paso.rutaPasoId}`];
    const scopedMap =
      ctx.modoColorPorPaso &&
      typeof ctx.modoColorPorPaso === 'object' &&
      !Array.isArray(ctx.modoColorPorPaso)
        ? (ctx.modoColorPorPaso as Record<string, unknown>)
        : {};
    const mappedByConfig = scopedMap[paso.configPasoId];
    const mappedByPaso = scopedMap[paso.rutaPasoId];
    const scoped = normalizeModoColor(
      scopedByConfig ?? scopedByPaso ?? mappedByConfig ?? mappedByPaso,
    );
    if (scoped) return scoped;

    if (!this.pasoAdmiteModoColorComercial(paso)) return null;
    return normalizeModoColor(ctx.modoColor);
  }

  private pasoAdmiteModoColorComercial(paso: PasoCargado) {
    const perfilesDisponibles = this.filtrarPerfilesCompatibles(
      paso.familiaCodigo,
      paso.perfilesDisponibles,
    );
    return perfilesDisponibles.some(
      (perfil) => getModoColorsFromPerfil(perfil).length > 0,
    );
  }

  private resolverModoColorEfectivoConsumibles(
    paso: PasoCargado,
    jobContext: JobContext,
  ) {
    const elegido = this.resolverModoColorComercial(paso, jobContext);
    if (elegido) return elegido;

    const params =
      paso.paramsPasoJson &&
      typeof paso.paramsPasoJson === 'object' &&
      !Array.isArray(paso.paramsPasoJson)
        ? (paso.paramsPasoJson as Record<string, unknown>)
        : {};
    const modoColorConfig =
      params.modoColorConfig &&
      typeof params.modoColorConfig === 'object' &&
      !Array.isArray(params.modoColorConfig)
        ? (params.modoColorConfig as Record<string, unknown>)
        : {};
    const defaultMode = normalizeModoColor(modoColorConfig.defaultMode);
    if (defaultMode) return defaultMode;

    const perfil =
      paso.perfil ??
      paso.perfilesDisponibles?.find((item) => item.id === paso.perfilM1Id);
    const modos = getModoColorsFromPerfil(perfil);
    if (modos.length === 1) return modos[0];
    if (modos.includes('CMYK')) return 'CMYK';
    return modos[0] ?? null;
  }

  private findPerfilCompatiblePorModoColor(
    paso: PasoCargado,
    modoColor: string,
  ) {
    const perfilesDisponibles = this.filtrarPerfilesCompatibles(
      paso.familiaCodigo,
      paso.perfilesDisponibles,
    );
    return perfilesDisponibles.find((perfil) =>
      modoColorMatchesPerfil(perfil, modoColor),
    );
  }

  /**
   * Escalón de gramaje ("hasta N g/m²"), no rango: gana el escalón más chico
   * que todavía cubre el papel —papel de 150 g/m² con perfiles hasta
   * 100 / 250 / 400 elige el de 250—. Lo usan guillotina (cuántos pliegos
   * entran en la pila) e impresión láser (a más gramaje, menos ppm).
   *
   * Si ningún escalón lo cubre gana el más grueso: menos pliegos por tanda,
   * más tandas, que es el lado conservador para cotizar.
   */
  private elegirPorEscalonDeGramaje<
    T extends { activo: boolean; detalleJson?: unknown },
  >(perfiles: T[], gramaje: number): T | null {
    const escalones = perfiles
      .filter((perfil) => perfil.activo)
      .map((perfil) => ({
        perfil,
        hasta: this.numeroPositivo(
          this.asRecord(perfil.detalleJson).gramajeMaxGr,
        ),
      }))
      .filter(
        (item): item is { perfil: T; hasta: number } => item.hasta !== null,
      )
      .sort((a, b) => a.hasta - b.hasta);

    if (escalones.length === 0) return null;
    const cubre = escalones.find((item) => gramaje <= item.hasta);
    return (cubre ?? escalones[escalones.length - 1]).perfil;
  }

  /**
   * F.2.4 / G-M8 — Selección automática de perfil dentro de la máquina M-1.
   *
   * Estrategia (en orden):
   *  0. Perfil del nivel para la máquina activa; luego selección comercial
   *     explícita anterior. Un perfil del nivel inválido detiene la cotización.
   *  1. **Regla declarativa** (G-M8): cada perfil puede declarar
   *     `detalleJson.reglaSeleccion: JsonLogic`. El motor evalúa la regla
   *     contra el JobContext y elige el PRIMER perfil activo cuya regla
   *     devuelve `true`. Esto cubre cualquier criterio (caras, gramaje,
   *     tipo trabajo, calidad, etc.) sin código por familia.
   *  2. **Heurística legacy** (fallback): para `impresion_por_hoja` con
   *     `jobContext.caras`, busca perfil "doble"/"simple" por nombre o
   *     `detalleJson.dobleFaz`. Útil cuando los perfiles del seed no
   *     declaran reglas explícitas.
   *  3. Si nada match → mantener perfil default del config.
   *
   * Devuelve el perfil resuelto (o null si no se cambió nada respecto al default).
   */
  private resolverPerfil(
    paso: PasoCargado,
    jobContext: JobContext,
    contextoMaterial?: {
      materiaPrimaId?: string | null;
      canonicalMaterialKey?: string | null;
      espesorMm?: number | null;
    } | null,
  ): NonNullable<PasoCargado['perfil']> | null {
    const perfilesDisponibles = this.filtrarPerfilesCompatibles(
      paso.familiaCodigo,
      paso.perfilesDisponibles?.filter(p => !(p.detalleJson && typeof p.detalleJson === 'object' && 'procesamientoCorteVersion' in p.detalleJson)),
    );
    const perfilNivelId = perfilIdDelNivel(
      paso,
      jobContext as Record<string, unknown>,
    );
    if (perfilNivelId) {
      const elegido = perfilesDisponibles.find(
        (p) => p.id === perfilNivelId && p.activo !== false,
      );
      if (!elegido)
        throw new MotorCotizacionError(
          'perfil_nivel_invalido',
          'El perfil del nivel elegido no está activo o no pertenece a la máquina de este paso.',
          'Revisá el perfil asignado en Niveles antes de volver a cotizar.',
          {
            configPasoId: paso.configPasoId,
            maquinaId: paso.maquina?.id ?? paso.maquinaM1Id,
            perfilId: perfilNivelId,
          },
        );
      // Incluso si es el default: un nivel explícito evita la autoselección posterior.
      return { ...elegido, productivityUnit: elegido.productivityUnit ?? null };
    }
    if (perfilesDisponibles.length <= 1) {
      return null; // no hay alternativas, mantener default
    }

    const ctx = jobContext as unknown as Record<string, unknown>;

    // ─── 0. Override explícito del comercial ────────────────────────
    // `perfilSeleccionado_${configPasoId}` (o rutaPasoId): el comercial
    // eligió un perfil concreto en la OT ("Modificar perfil de impresión").
    // Gana a toda resolución automática — es una decisión técnica explícita.
    // Sólo aplica si el perfil pertenece a la máquina activa y es compatible.
    const perfilOverrideId =
      (typeof ctx[`perfilSeleccionado_${paso.configPasoId}`] === 'string'
        ? (ctx[`perfilSeleccionado_${paso.configPasoId}`] as string)
        : null) ??
      (typeof ctx[`perfilSeleccionado_${paso.rutaPasoId}`] === 'string'
        ? (ctx[`perfilSeleccionado_${paso.rutaPasoId}`] as string)
        : null);
    if (perfilOverrideId) {
      const elegido = perfilesDisponibles.find(
        (perfil) => perfil.id === perfilOverrideId,
      );
      if (elegido) {
        if (elegido.id === paso.perfilM1Id) return null; // ya es el default
        return {
          id: elegido.id,
          nombre: elegido.nombre,
          tipoPerfil: elegido.tipoPerfil,
          productivityValue: elegido.productivityValue,
          productivityUnit: elegido.productivityUnit ?? null,
          setupMin: elegido.setupMin,
          cleanupMin: elegido.cleanupMin,
          feedReloadMin: elegido.feedReloadMin,
          detalleJson: elegido.detalleJson,
        };
      }
      // Override inválido (perfil de otra máquina / inactivo): se ignora y
      // sigue la resolución automática.
    }

    // ─── 1. Regla declarativa por perfil ────────────────────────────
    // Una regla explícita expresa una decisión técnica más específica que las
    // heurísticas de familia. Se evalúa antes de caras/color/gramaje, tal como
    // declara el contrato de selección G-M8.
    for (const perfil of perfilesDisponibles) {
      if (!perfil.activo) continue;
      const detalle = (perfil.detalleJson ?? {}) as Record<string, unknown>;
      const regla = detalle.reglaSeleccion ?? detalle.condicion ?? null;
      if (regla === null || regla === undefined) continue;
      const evaluacion = evaluarRegla(regla, ctx);
      if (evaluacion.error) continue;
      if (evaluacion.resultado === true) {
        if (perfil.id === paso.perfilM1Id) return null;
        return {
          id: perfil.id,
          nombre: perfil.nombre,
          tipoPerfil: perfil.tipoPerfil,
          productivityValue: perfil.productivityValue,
          productivityUnit: perfil.productivityUnit ?? null,
          setupMin: perfil.setupMin,
          cleanupMin: perfil.cleanupMin,
          feedReloadMin: perfil.feedReloadMin,
          detalleJson: perfil.detalleJson,
        };
      }
    }

    // ─── Láser: auto-selección por OPERACIÓN + MATERIAL + ESPESOR ───
    // El paso define CORTE/GRABADO y el sustrato preliminar aporta la materia
    // prima y el espesor. Los perfiles legados con códigos canónicos también
    // siguen siendo compatibles.
    const idxPorOperacion = indicePerfilUnicoPorOperacion(
      paso.familiaCodigo,
      perfilesDisponibles,
      contextoMaterial,
    );
    if (idxPorOperacion !== null) {
      const elegido = perfilesDisponibles[idxPorOperacion];
      if (elegido.id === paso.perfilM1Id) return null; // ya es el default
      return {
        id: elegido.id,
        nombre: elegido.nombre,
        tipoPerfil: elegido.tipoPerfil,
        productivityValue: elegido.productivityValue,
        productivityUnit: elegido.productivityUnit ?? null,
        setupMin: elegido.setupMin,
        cleanupMin: elegido.cleanupMin,
        feedReloadMin: elegido.feedReloadMin,
        detalleJson: elegido.detalleJson,
      };
    }

    // ─── 2. Modo de color (genérico) + primitiva de selección ────────
    //
    // El filtro por modo de color es del MOTOR: aplica a cualquier familia
    // que lo declare al cotizar. La selección FINA es oficio de la familia
    // (`primitivas.seleccionPerfil`): la cadena caras→gramaje de impresión
    // por hoja, el escalón de gramaje de guillotina. Una primitiva que
    // devuelve null NO decide y el pipeline sigue (reglas declarativas).
    // [P3: eran dos bloques por familiaCodigo — ver docs §5 por la cadena]
    const modoColor = this.resolverModoColorComercial(paso, jobContext);
    const codigoSeleccion = primitivasDeFamilia(
      paso.familiaCodigo,
    )?.seleccionPerfil;
    const primitivaSeleccion = codigoSeleccion
      ? REGISTRO_SELECCION_PERFIL[codigoSeleccion]
      : undefined;
    if (modoColor || primitivaSeleccion) {
      // Filtro genérico: modo de color. Si nadie lo declara, no descarta a
      // nadie; si descarta a todos, tampoco.
      let candidatos = modoColor
        ? perfilesDisponibles.filter((perfil) =>
            modoColorMatchesPerfil(perfil, modoColor),
          )
        : perfilesDisponibles;
      if (candidatos.length === 0) candidatos = perfilesDisponibles;

      const elegido = primitivaSeleccion
        ? primitivaSeleccion(paso, jobContext, candidatos, {
            carasEfectivas: (p, jc) => this.carasEfectivasPaso(p, jc),
            perfilEsDobleFaz: (perfil) => this.perfilEsDobleFaz(perfil),
            elegirPorEscalonDeGramaje: (cands, gramaje) =>
              this.elegirPorEscalonDeGramaje(cands, gramaje),
            numeroPositivo: (value) => this.numeroPositivo(value),
          })
        : // Sin primitiva: el desempate declarado gana, en este orden:
          //  1. `perfilDefaultPorModo[modo]` — el default POR MODO de la
          //     candidata activa. Un default global no alcanza con varios
          //     modos habilitados: el modo no-default caía a candidatos[0]
          //     (orden de carga, inestable) — hallazgo del usuario 2026-08-11.
          //  2. El perfil DEFAULT global del paso, si es compatible con el
          //     modo elegido (fix CMYK del 2026-08-10).
          //  3. Escalón de gramaje y primer candidato (histórico).
          (() => {
            const porModoId = modoColor
              ? (paso.perfilDefaultPorModo?.[modoColor] ?? null)
              : null;
            if (porModoId) {
              const defaultDelModo = candidatos.find(
                (perfil) => perfil.id === porModoId,
              );
              if (defaultDelModo) return defaultDelModo;
              // Mapa apuntando a un perfil incompatible/inactivo: se ignora
              // y sigue la cadena (no se rompe la cotización por config vieja).
            }
            const defaultCompatible = candidatos.find(
              (perfil) => perfil.id === paso.perfilM1Id,
            );
            if (defaultCompatible) return defaultCompatible;
            const gramaje = this.numeroPositivo(
              ctx.gramajeMaterialGr ?? ctx.gramajeGr ?? ctx.gramaje,
            );
            return gramaje
              ? (this.elegirPorEscalonDeGramaje(candidatos, gramaje) ??
                  candidatos[0])
              : candidatos[0];
          })();

      if (elegido) {
        if (elegido.id === paso.perfilM1Id) return null;
        return {
          id: elegido.id,
          nombre: elegido.nombre,
          tipoPerfil: elegido.tipoPerfil,
          productivityValue: elegido.productivityValue,
          productivityUnit: elegido.productivityUnit ?? null,
          setupMin: elegido.setupMin,
          cleanupMin: elegido.cleanupMin,
          feedReloadMin: elegido.feedReloadMin,
          detalleJson: elegido.detalleJson,
        };
      }
      // Sin decisión → sigue el pipeline.
    }

    // No hubo cambio
    return null;
  }

  /** Corre los diagnósticos que la familia DECLARA (`primitivas.avisos`).
   *  Son WARNINGS a propósito: nunca cortan la cotización.
   *  [P4: era `avisarFaltaPerfilDobleFaz`, con gate por familiaCodigo] */
  private emitirAvisosDeFamilia(
    errores: ErrorMotor[],
    paso: PasoCargado,
    jobContext: JobContext,
    perfilResuelto: NonNullable<PasoCargado['perfil']> | null,
  ) {
    const codigos = primitivasDeFamilia(paso.familiaCodigo)?.avisos ?? [];
    for (const codigo of codigos) {
      const primitiva = REGISTRO_AVISOS[codigo];
      if (!primitiva) continue;
      primitiva(paso, jobContext, perfilResuelto, errores, {
        carasEfectivas: (p, jc) => this.carasEfectivasPaso(p, jc),
        perfilEsDobleFaz: (perfil) => this.perfilEsDobleFaz(perfil),
        perfilesCompatibles: (p) =>
          this.filtrarPerfilesCompatibles(
            p.familiaCodigo,
            p.perfilesDisponibles,
          ),
      });
    }
  }

  /**
   * v3.0 (doc §5): discriminante canónico `detalle.caras` ('SIMPLE_FAZ' |
   * 'DOBLE_FAZ'); retro-compat con `detalle.dobleFaz` y nombre del perfil.
   */
  private perfilEsDobleFaz(perfil: {
    nombre: string;
    detalleJson?: unknown;
  }): boolean {
    const detalle =
      perfil.detalleJson && typeof perfil.detalleJson === 'object'
        ? (perfil.detalleJson as Record<string, unknown>)
        : {};
    // La señal EXPLÍCITA gana sobre el nombre: un perfil "Simple faz doble
    // pasada" declara caras=SIMPLE_FAZ y no debe leerse como doble faz sólo
    // porque el nombre contiene "doble". El regex queda como último recurso
    // para perfiles que no declaran nada (hoy ninguno de impresión).
    if (detalle.caras === 'DOBLE_FAZ' || detalle.dobleFaz === true) return true;
    if (detalle.caras === 'SIMPLE_FAZ' || detalle.dobleFaz === false) {
      return false;
    }
    return /doble/i.test(perfil.nombre);
  }

  /**
   * F.2.7 — Calcula los cargos directos a nivel COTIZACIÓN.
   *
   * Itera los cargos pre-declarados en el producto, evalúa activación
   * (OBLIGATORIO/OPCIONAL/CONDICIONAL) y calcula el monto según el modo:
   *  - MONTO_FIJO_PLANO: lee del config (con override si aplica)
   *  - PORCENTAJE_SOBRE_BASE: % × subtotal de la cotización
   *  - POR_UNIDAD_INPUT: precioPorUnidad × valor del input declarado
   */
  private aplicarCargosCotizacion(
    cargos: ProductoCargado['cargosDirectosCotizacion'],
    jobContext: JobContext,
    subtotalCotizacion: number,
    errores: ErrorMotor[],
  ): CargoDirectoEjecutado[] {
    const ejecutados: CargoDirectoEjecutado[] = [];
    for (const cargo of cargos) {
      // Activación
      const activacion = this.evaluarActivacionCargo(cargo, jobContext);
      if (activacion.error) {
        errores.push({
          codigo: 'regla_cargo_invalida',
          severidad: 'ERROR',
          mensaje: `No se pudo evaluar el cargo "${cargo.catalogo.nombre}": ${activacion.error}`,
          sugerencia: 'Corregir la activación o configuración del cargo.',
          contexto: { cargoId: cargo.id, cargoCodigo: cargo.catalogo.codigo },
        });
        continue;
      }
      if (!activacion.activado) continue;

      const config = this.combinarConfigCargo(
        cargo.catalogo.configJson,
        cargo.configOverrideJson,
      );
      let monto: number;
      try {
        monto = this.calcularMontoCargo(
          cargo.catalogo.modoCalculo,
          config,
          jobContext,
          subtotalCotizacion,
        );
      } catch (error) {
        errores.push({
          codigo: 'config_cargo_invalida',
          severidad: 'ERROR',
          mensaje: `El cargo "${cargo.catalogo.nombre}" no se puede calcular: ${error instanceof Error ? error.message : String(error)}`,
          sugerencia: 'Completar la configuración monetaria del cargo.',
          contexto: { cargoId: cargo.id, cargoCodigo: cargo.catalogo.codigo },
        });
        continue;
      }

      ejecutados.push({
        cargoDirectoCatalogoId: cargo.cargoDirectoCatalogoId,
        cargoCodigo: cargo.catalogo.codigo,
        cargoNombre: cargo.catalogo.nombre,
        modoCalculo: cargo.catalogo.modoCalculo as
          | 'MONTO_FIJO_PLANO'
          | 'PORCENTAJE_SOBRE_BASE'
          | 'POR_UNIDAD_INPUT',
        monto,
        aplicaMargen: cargo.aplicaMargenOverride ?? cargo.catalogo.aplicaMargen,
        detalle: { config, baseCalculo: subtotalCotizacion },
      });
    }
    return ejecutados;
  }

  private evaluarActivacionCargo(
    cargo: {
      modoActivacion: string;
      condicionActivacionJson: unknown;
      id: string;
    },
    jobContext: JobContext,
  ): { activado: boolean; error?: string } {
    if (cargo.modoActivacion === 'OBLIGATORIO') return { activado: true };
    if (cargo.modoActivacion === 'OPCIONAL') {
      const opcionales = jobContext.opcionalesActivados ?? {};
      return { activado: opcionales[cargo.id] === true };
    }
    if (cargo.modoActivacion === 'CONDICIONAL') {
      const r = evaluarRegla(
        cargo.condicionActivacionJson,
        jobContext as unknown as Record<string, unknown>,
      );
      return r.error
        ? { activado: false, error: r.error }
        : { activado: r.resultado };
    }
    return {
      activado: false,
      error: `Modo de activación desconocido: ${cargo.modoActivacion}`,
    };
  }

  /**
   * F.2.7 — Calcula el monto del cargo según su modoCalculo.
   * Lee del configJson (puede haber override en la asociación producto/paso).
   */
  private calcularMontoCargo(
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
  private combinarConfigCargo(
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

  /**
   * F.2.6 — Aplica los multiplicadores activos del paso a la cantidad base.
   *
   * El paso del producto declara `multiplicadoresActivos: string[]` (ej: ['caras', 'tipoCopia']).
   * Cada multiplicador lee su valor del JobContext y multiplica la cantidad.
   *
   * Multiplicadores soportados (MVP):
   *  - 'caras': multiplica por jobContext.caras (1 simple, 2 doble faz)
   *  - 'tipoCopia': multiplica por jobContext.tipoCopia (1, 2, 3)
   *  - 'hojasPorLibro': multiplica por jobContext.hojasPorLibro (anillado)
   *  - 'cantidadModificacionesPorPieza': multiplica por jobContext.cantidadModificacionesPorPieza
   *  - cualquier otro string: lee dinámicamente del JobContext (truthy default 1)
   */
  private aplicarMultiplicadores(
    cantidadBase: number,
    paso: PasoCargado,
    jobContext: JobContext,
  ): number {
    if (
      !paso.multiplicadoresActivos ||
      paso.multiplicadoresActivos.length === 0
    ) {
      return cantidadBase;
    }
    let resultado = cantidadBase;
    for (const codigoMult of paso.multiplicadoresActivos) {
      const valor =
        codigoMult === 'caras'
          ? this.carasEfectivasPaso(paso, jobContext)
          : (jobContext as Record<string, unknown>)[codigoMult];
      if (typeof valor === 'number' && valor > 0) {
        resultado *= valor;
      }
    }
    return resultado;
  }

  // ============================================================================
  // CARGA DE DATOS DEL DB
  // ============================================================================

  /**
   * Pieza de desgaste tal como la ve el motor. El precio sale de la variante
   * de inventario cuando el repuesto está dado de alta; si no, del precio
   * suelto que declaró la imprenta en la ficha de la máquina.
   */
  private toComponenteDesgasteCargado(componente: {
    id: string;
    nombre: string;
    tipo: string;
    vidaUtilEstimada: unknown;
    unidadDesgaste: string;
    precioUnitario: unknown;
    soloColor: boolean;
    activo: boolean;
    materiaPrimaVarianteId: string | null;
    materiaPrimaVariante?: {
      id: string;
      sku: string;
      activo: boolean;
      precioReferencia: unknown;
      moneda?: string | null;
      unidadPrecio?: string | null;
      unidadCompra?: string | null;
      unidadStock?: string | null;
      contextoUnidades?: MaterialUnitContext;
      equivalenciaCompra?: unknown;
      unidadUso?: string | null;
      equivalenciasJson?: unknown;
      atributosVarianteJson?: unknown;
      materiaPrima?: {
        activo: boolean;
        unidadCompra?: string;
        unidadUso?: string | null;
        unidadStock?: string;
        templateId?: string;
      } | null;
    } | null;
  }): ComponenteDesgasteCargado {
    return {
      id: componente.id,
      nombre: componente.nombre,
      tipo: componente.tipo.toLowerCase(),
      vidaUtilEstimada:
        componente.vidaUtilEstimada == null
          ? null
          : Number(componente.vidaUtilEstimada),
      unidadDesgaste: componente.unidadDesgaste.toLowerCase(),
      precioUnitario:
        componente.precioUnitario == null
          ? null
          : Number(componente.precioUnitario),
      soloColor: componente.soloColor,
      activo: componente.activo,
      materiaPrimaVarianteId: componente.materiaPrimaVarianteId,
      materiaPrimaVariante: componente.materiaPrimaVariante
        ? {
            id: componente.materiaPrimaVariante.id,
            sku: componente.materiaPrimaVariante.sku,
            activo: componente.materiaPrimaVariante.activo,
            materiaPrimaActiva:
              componente.materiaPrimaVariante.materiaPrima?.activo ?? false,
            precioReferencia: precioMaterialEnMonedaCotizacion(
              componente.materiaPrimaVariante,
            ),
          }
        : null,
    };
  }

  private toConsumibleCargado(consumible: {
    id: string;
    perfilOperativoId: string | null;
    nombre: string;
    tipo: string;
    unidad: string;
    rendimientoEstimado: unknown;
    consumoBase: unknown;
    consumoPorCoberturaJson?: unknown;
    activo: boolean;
    detalleJson: unknown;
    materiaPrimaVariante: {
      id: string;
      sku: string;
      activo: boolean;
      nombreVariante?: string | null;
      precioReferencia: unknown;
      moneda?: string | null;
      unidadPrecio?: string | null;
      unidadCompra?: string | null;
      equivalenciaCompra?: unknown;
      unidadUso?: string | null;
      equivalenciasJson?: unknown;
      unidadStock?: string | null;
      contextoUnidades?: MaterialUnitContext;
      atributosVarianteJson: unknown;
      materiaPrima?: {
        nombre: string;
        activo: boolean;
        unidadStock: string;
        unidadCompra?: string;
        unidadUso?: string | null;
        templateId: string;
        tipoTecnico: string;
      };
    };
  }) {
    return {
      id: consumible.id,
      perfilOperativoId: consumible.perfilOperativoId,
      nombre: consumible.nombre,
      tipo: consumible.tipo.toLowerCase(),
      unidad: consumible.unidad.toLowerCase(),
      rendimientoEstimado:
        consumible.rendimientoEstimado == null
          ? null
          : Number(consumible.rendimientoEstimado),
      consumoBase:
        consumible.consumoBase == null ? null : Number(consumible.consumoBase),
      consumoPorCoberturaJson: consumible.consumoPorCoberturaJson ?? null,
      activo: consumible.activo,
      detalleJson: consumible.detalleJson,
      materialVariante: {
        id: consumible.materiaPrimaVariante.id,
        sku: consumible.materiaPrimaVariante.sku,
        activo: consumible.materiaPrimaVariante.activo,
        materiaPrimaActiva:
          consumible.materiaPrimaVariante.materiaPrima?.activo ?? false,
        nombreVariante: consumible.materiaPrimaVariante.nombreVariante ?? null,
        materiaPrimaNombre:
          consumible.materiaPrimaVariante.materiaPrima?.nombre ?? null,
        materiaPrimaTemplateId:
          consumible.materiaPrimaVariante.materiaPrima?.templateId ?? null,
        materiaPrimaTipoTecnico:
          consumible.materiaPrimaVariante.materiaPrima?.tipoTecnico ?? null,
        precioReferencia: precioMaterialEnMonedaCotizacion(
          consumible.materiaPrimaVariante,
        ),
        unidadStock: materialPriceContext(consumible.materiaPrimaVariante)
          .unidadUso,
        contextoUnidades: materialPriceContext(consumible.materiaPrimaVariante),
        atributosVarianteJson: consumible.materiaPrimaVariante
          .atributosVarianteJson as Record<string, unknown> | null,
      },
    };
  }

  private async cargarProductoYRuta(
    tenantId: string,
    productoId: string,
    rutaAlternativaIdInput: string | null,
    jobCopiado?: Record<string, unknown>,
  ): Promise<ProductoCargado> {
    const producto = await this.prisma.producto.findFirst({
      where: { id: productoId, tenantId, activo: true },
      include: {
        rutasAlternativas: {
          where: {
            activo: true,
            ...(rutaAlternativaIdInput ? { id: rutaAlternativaIdInput } : {}),
          },
          orderBy: [{ esPreferida: 'desc' }, { orden: 'asc' }],
          take: 1,
          include: {
            ruta: true,
            configPasos: {
              include: {
                rutaPaso: true,
                maquinaM1: {
                  include: {
                    centroCostoPrincipal: {
                      select: { id: true, nombre: true },
                    },
                    perfilesOperativos: true,
                    componentesDesgaste: {
                      where: { activo: true },
                      include: {
                        materiaPrimaVariante: {
                          include: {
                            materiaPrima: {
                              select: {
                                activo: true,
                                unidadStock: true,
                                unidadUso: true,
                                unidadCompra: true,
                                templateId: true,
                              },
                            },
                          },
                        },
                      },
                    },
                    consumibles: {
                      where: { activo: true },
                      include: {
                        materiaPrimaVariante: {
                          include: {
                            materiaPrima: {
                              select: {
                                nombre: true,
                                activo: true,
                                unidadStock: true,
                                unidadUso: true,
                                unidadCompra: true,
                                templateId: true,
                                tipoTecnico: true,
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
                perfilM1: true,
                centroCosto: true,
                tercerizadoEntradas: { where: { activo: true } },
                slotsMateriales: {
                  include: {
                    materialVariante: {
                      include: {
                        materiaPrima: {
                          select: {
                            id: true,
                            nombre: true,
                            canonicalMaterialKey: true,
                            activo: true,
                            unidadStock: true,
                            unidadUso: true,
                            unidadCompra: true,
                            subfamilia: true,
                            templateId: true,
                            tipoTecnico: true,
                          },
                        },
                      },
                    },
                    candidatos: {
                      orderBy: { orden: 'asc' },
                      include: {
                        materiaPrima: {
                          select: {
                            id: true,
                            nombre: true,
                            familia: true,
                            subfamilia: true,
                            templateId: true,
                            // Para el modo `todasLasVariantes`: la lista viva de
                            // variantes activas del material.
                            variantes: {
                              where: { activo: true },
                              orderBy: { createdAt: 'asc' },
                              select: { id: true },
                            },
                          },
                        },
                        defaultVariante: true,
                        variantes: {
                          orderBy: { orden: 'asc' },
                          include: {
                            variante: {
                              include: {
                                materiaPrima: {
                                  select: {
                                    nombre: true,
                                    activo: true,
                                    unidadStock: true,
                                    unidadUso: true,
                                    unidadCompra: true,
                                    templateId: true,
                                    tipoTecnico: true,
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
                maquinasCandidatas: {
                  where: { activo: true },
                  orderBy: [{ esPreferida: 'desc' }, { orden: 'asc' }],
                  include: {
                    perfilDefault: true,
                    maquina: {
                      include: {
                        centroCostoPrincipal: {
                          select: { id: true, nombre: true },
                        },
                        perfilesOperativos: true,
                        componentesDesgaste: {
                          where: { activo: true },
                          include: {
                            materiaPrimaVariante: {
                              include: {
                                materiaPrima: {
                                  select: {
                                    activo: true,
                                    unidadStock: true,
                                    unidadUso: true,
                                    unidadCompra: true,
                                    templateId: true,
                                  },
                                },
                              },
                            },
                          },
                        },
                        consumibles: {
                          where: { activo: true },
                          include: {
                            materiaPrimaVariante: {
                              include: {
                                materiaPrima: {
                                  select: {
                                    nombre: true,
                                    activo: true,
                                    unidadStock: true,
                                    unidadUso: true,
                                    unidadCompra: true,
                                    templateId: true,
                                    tipoTecnico: true,
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
                cargosDirectosPaso: {
                  where: {
                    activo: true,
                    cargoDirectoCatalogo: { activo: true },
                  },
                  include: { cargoDirectoCatalogo: true },
                },
              },
              orderBy: { rutaPaso: { orden: 'asc' } },
            },
          },
        },
        cargosDirectosCotizacion: {
          where: {
            activo: true,
            cargoDirectoCatalogo: { activo: true },
          },
          include: { cargoDirectoCatalogo: true },
        },
      },
    });

    if (!producto) {
      throw new MotorCotizacionError(
        'producto_no_encontrado',
        `Producto no encontrado: ${productoId}`,
        'Verificar que el producto existe, está activo y pertenece al tenant.',
      );
    }
    await this.capacidadesPlan.exigirTodas(
      tenantId,
      capacidadesProductoCopiado(producto, jobCopiado),
    );
    if (rutaAlternativaIdInput && producto.rutasAlternativas.length === 0) {
      throw new MotorCotizacionError(
        'ruta_alternativa_no_encontrada',
        `La ruta alternativa ${rutaAlternativaIdInput} no pertenece al producto ${producto.codigo} o no está activa.`,
        'Elegir una ruta activa del producto y volver a cotizar.',
        { productoId, rutaAlternativaId: rutaAlternativaIdInput },
      );
    }
    if (producto.rutasAlternativas.length === 0) {
      throw new MotorCotizacionError(
        'producto_sin_rutas_activas',
        `Producto ${producto.codigo} no tiene rutas alternativas activas`,
        'Configurar y activar al menos una ruta de producción.',
      );
    }

    // Una selección explícita es un contrato: nunca se reemplaza
    // silenciosamente por otra ruta porque eso cotizaría un proceso distinto.
    const rutaAlt = producto.rutasAlternativas[0];

    if (!rutaAlt) {
      throw new MotorCotizacionError(
        'ruta_alternativa_no_resoluble',
        `No se pudo elegir ruta alternativa para producto ${producto.codigo}`,
        'Marcar una ruta como preferida o activar una ruta del producto.',
      );
    }

    const rutaVersion = await this.prisma.rutaVersion.findFirst({
      where: {
        tenantId,
        rutaId: rutaAlt.rutaId,
        version: rutaAlt.rutaVersion,
      },
    });
    if (!rutaVersion) {
      throw new MotorCotizacionError(
        'ruta_version_no_encontrada',
        `La ruta ${rutaAlt.ruta.codigo} no tiene snapshot de versión ${rutaAlt.rutaVersion}`,
        'Volver a publicar o sincronizar la ruta de producción.',
      );
    }
    const snapshotPasos = this.parseRutaVersionSnapshot(
      rutaVersion.snapshotJson,
    );
    const snapshotById = new Map(
      snapshotPasos.filter((p) => p.id).map((p) => [p.id!, p]),
    );
    const usaSnapshotConIds = snapshotById.size > 0;
    const configPasosVersionados = rutaAlt.configPasos
      .filter((cp) => {
        if (usaSnapshotConIds) return snapshotById.has(cp.rutaPasoId);
        return cp.rutaPaso.version === rutaAlt.rutaVersion;
      })
      .sort((a, b) => {
        if (a.ordenFlujo != null && b.ordenFlujo != null) {
          return a.ordenFlujo - b.ordenFlujo;
        }
        const ordenA =
          snapshotById.get(a.rutaPasoId)?.orden ?? a.rutaPaso.orden;
        const ordenB =
          snapshotById.get(b.rutaPasoId)?.orden ?? b.rutaPaso.orden;
        return ordenA - ordenB;
      });

    // E.1 — defaults declarados de las familias de la ruta (fallback vivo).
    const defaultsPorFamilia = await this.cargarDefaultsFamilias(
      tenantId,
      configPasosVersionados.map(
        (cp) =>
          snapshotById.get(cp.rutaPasoId)?.familiaCodigo ??
          cp.rutaPaso.familiaCodigo,
      ),
    );

    const pasos: PasoCargado[] = configPasosVersionados.map((cp) => {
      const snapshotPaso = snapshotById.get(cp.rutaPasoId);
      const ordenPaso = snapshotPaso?.orden ?? cp.rutaPaso.orden;
      const familiaCodigo =
        snapshotPaso?.familiaCodigo ?? cp.rutaPaso.familiaCodigo;
      if (cp.maquinaM1 && !this.maquinaDisponible(cp.maquinaM1)) {
        throw new MotorCotizacionError(
          'maquina_configurada_no_disponible',
          `La máquina configurada en el paso ${ordenPaso} no está activa, lista o disponible.`,
          'Elegir una máquina activa y con configuración lista para este paso.',
          { rutaPasoId: cp.rutaPasoId, maquinaId: cp.maquinaM1Id },
        );
      }
      if (cp.perfilM1 && !cp.perfilM1.activo) {
        throw new MotorCotizacionError(
          'perfil_configurado_no_disponible',
          `El perfil configurado en el paso ${ordenPaso} ya no está activo.`,
          'Elegir un perfil operativo activo para este paso.',
          { rutaPasoId: cp.rutaPasoId, perfilId: cp.perfilM1Id },
        );
      }
      const maquinasCandidatasDisponibles = cp.maquinasCandidatas.filter(
        (candidata) => this.maquinaDisponible(candidata.maquina),
      );
      const defaultsFamilia = defaultsPorFamilia.get(familiaCodigo);
      return aplicarCentroDefault({
        rutaPasoId: cp.rutaPaso.id,
        rutaPasoOrden: ordenPaso,
        familiaCodigo,
        nombreVisible: cp.nombreVisible,
        configPasoId: cp.id,
        modoActivacion: cp.modoActivacion,
        condicionActivacionJson: cp.condicionActivacionJson,
        modoTiempo: cp.modoTiempo,
        mecanismoCantidad: cp.mecanismoCantidad,
        mecanismoCantidadConfigJson: cp.mecanismoCantidadConfigJson,
        multiplicadoresActivos: cp.multiplicadoresActivos,
        paramsPasoJson: cp.paramsPasoJson,
        maquinaM1Id: cp.maquinaM1Id,
        perfilM1Id: cp.perfilM1Id,
        centroCostoId: cp.maquinaM1Id ? null : cp.centroCostoId,
        setupOverrideMin: cp.setupOverrideMin
          ? Number(cp.setupOverrideMin)
          : null,
        cleanupOverrideMin: cp.cleanupOverrideMin
          ? Number(cp.cleanupOverrideMin)
          : null,
        tiempoFijoOverrideMin: cp.tiempoFijoOverrideMin
          ? Number(cp.tiempoFijoOverrideMin)
          : null,
        dotacionOperarios: cp.dotacionOperarios ?? 1,
        requiereRutaPasoIds: cp.requiereRutaPasoIds ?? [],
        tercerizado: cp.tercerizado,
        proveedorId: cp.proveedorId,
        fuenteCostoTercerizado: cp.fuenteCostoTercerizado,
        tercerizadoConfigJson: cp.tercerizadoConfigJson,
        plazoProveedorDias: cp.plazoProveedorDias,
        tercerizadoEntradas: cp.tercerizadoEntradas.map((e) => ({
          claveMatch: e.claveMatch,
          valoresJson: e.valoresJson,
          cantidad: e.cantidad,
          costo: Number(e.costo),
        })),
        maquina: cp.maquinaM1
          ? {
              id: cp.maquinaM1.id,
              codigo: cp.maquinaM1.codigo,
              nombre: cp.maquinaM1.nombre,
              plantilla: cp.maquinaM1.plantilla,
              espesorMaximo: cp.maquinaM1.espesorMaximo != null ? Number(cp.maquinaM1.espesorMaximo) : null,
              anchoUtil: cp.maquinaM1.anchoUtil
                ? Number(cp.maquinaM1.anchoUtil)
                : null,
              largoUtil: cp.maquinaM1.largoUtil
                ? Number(cp.maquinaM1.largoUtil)
                : null,
              centroCostoPrincipalId: cp.maquinaM1.centroCostoPrincipalId,
              centroCostoPrincipalNombre:
                cp.maquinaM1.centroCostoPrincipal?.nombre ?? null,
              parametrosTecnicosJson: cp.maquinaM1
                .parametrosTecnicosJson as Record<string, unknown> | null,
              consumibles: cp.maquinaM1.consumibles.map((c) =>
                this.toConsumibleCargado(c),
              ),
              componentesDesgaste: cp.maquinaM1.componentesDesgaste.map((d) =>
                this.toComponenteDesgasteCargado(d),
              ),
            }
          : undefined,
        perfil: cp.perfilM1
          ? {
              id: cp.perfilM1.id,
              nombre: cp.perfilM1.nombre,
              tipoPerfil: cp.perfilM1.tipoPerfil,
              productivityValue: cp.perfilM1.productivityValue
                ? Number(cp.perfilM1.productivityValue)
                : null,
              productivityUnit: cp.perfilM1.productivityUnit,
              setupMin: cp.perfilM1.setupMin
                ? Number(cp.perfilM1.setupMin)
                : null,
              cleanupMin: cp.perfilM1.cleanupMin
                ? Number(cp.perfilM1.cleanupMin)
                : null,
              feedReloadMin: cp.perfilM1.feedReloadMin
                ? Number(cp.perfilM1.feedReloadMin)
                : null,
              detalleJson: cp.perfilM1.detalleJson,
            }
          : undefined,
        centroCosto:
          !cp.maquinaM1Id && cp.centroCosto
            ? {
                id: cp.centroCosto.id,
                codigo: cp.centroCosto.codigo,
                nombre: cp.centroCosto.nombre,
              }
            : undefined,
        defaultsFamilia,
        perfilesDisponibles: cp.maquinaM1?.perfilesOperativos.map((p) => ({
          id: p.id,
          nombre: p.nombre,
          tipoPerfil: p.tipoPerfil,
          activo: p.activo,
          productivityValue: p.productivityValue
            ? Number(p.productivityValue)
            : null,
          productivityUnit: p.productivityUnit,
          setupMin: p.setupMin ? Number(p.setupMin) : null,
          cleanupMin: p.cleanupMin ? Number(p.cleanupMin) : null,
          feedReloadMin: p.feedReloadMin ? Number(p.feedReloadMin) : null,
          detalleJson: p.detalleJson,
        })),
        maquinasCandidatas: maquinasCandidatasDisponibles.map((mc) => ({
          id: mc.id,
          maquinaId: mc.maquinaId,
          perfilDefaultId: mc.perfilDefaultId,
          perfilDefaultPorModo:
            (mc.perfilDefaultPorModoJson as Record<string, string> | null) ??
            null,
          modoColorAllowedModes: mc.modoColorAllowedModes,
          esPreferida: mc.esPreferida,
          orden: mc.orden,
          maquina: {
            id: mc.maquina.id,
            codigo: mc.maquina.codigo,
            nombre: mc.maquina.nombre,
            plantilla: mc.maquina.plantilla,
            espesorMaximo: mc.maquina.espesorMaximo != null ? Number(mc.maquina.espesorMaximo) : null,
            anchoUtil: mc.maquina.anchoUtil
              ? Number(mc.maquina.anchoUtil)
              : null,
            largoUtil: mc.maquina.largoUtil
              ? Number(mc.maquina.largoUtil)
              : null,
            centroCostoPrincipalId: mc.maquina.centroCostoPrincipalId,
            centroCostoPrincipalNombre:
              mc.maquina.centroCostoPrincipal?.nombre ?? null,
            parametrosTecnicosJson: mc.maquina.parametrosTecnicosJson as Record<
              string,
              unknown
            > | null,
            consumibles: mc.maquina.consumibles.map((c) =>
              this.toConsumibleCargado(c),
            ),
            componentesDesgaste: mc.maquina.componentesDesgaste.map((d) =>
              this.toComponenteDesgasteCargado(d),
            ),
          },
          perfilesOperativos: mc.maquina.perfilesOperativos.map((p) => ({
            id: p.id,
            nombre: p.nombre,
            tipoPerfil: p.tipoPerfil,
            activo: p.activo,
            productivityValue: p.productivityValue
              ? Number(p.productivityValue)
              : null,
            productivityUnit: p.productivityUnit,
            setupMin: p.setupMin ? Number(p.setupMin) : null,
            cleanupMin: p.cleanupMin ? Number(p.cleanupMin) : null,
            feedReloadMin: p.feedReloadMin ? Number(p.feedReloadMin) : null,
            detalleJson: p.detalleJson,
          })),
          perfilDefault: mc.perfilDefault
            ? {
                id: mc.perfilDefault.id,
                nombre: mc.perfilDefault.nombre,
                tipoPerfil: mc.perfilDefault.tipoPerfil,
                activo: mc.perfilDefault.activo,
                productivityValue: mc.perfilDefault.productivityValue
                  ? Number(mc.perfilDefault.productivityValue)
                  : null,
                productivityUnit: mc.perfilDefault.productivityUnit,
                setupMin: mc.perfilDefault.setupMin
                  ? Number(mc.perfilDefault.setupMin)
                  : null,
                cleanupMin: mc.perfilDefault.cleanupMin
                  ? Number(mc.perfilDefault.cleanupMin)
                  : null,
                feedReloadMin: mc.perfilDefault.feedReloadMin
                  ? Number(mc.perfilDefault.feedReloadMin)
                  : null,
                detalleJson: mc.perfilDefault.detalleJson,
              }
            : null,
        })),
        slots: cp.slotsMateriales.map((s) => ({
          id: s.id,
          slotCodigo: s.slotCodigo,
          slotNombre: s.slotNombre,
          slotRol: s.slotRol,
          modoSeleccion: s.modoSeleccion,
          heredaDeRutaPasoId: s.heredaDeRutaPasoId,
          heredaDeSlotCodigo: s.heredaDeSlotCodigo,
          criterioMotorAuto: s.criterioMotorAuto,
          politicaStock: s.politicaStock ?? 'TODAS',
          criterioInputCampo: s.criterioInputCampo,
          criterioMaterialCampo: s.criterioMaterialCampo,
          criterioFiltroCampo: s.criterioFiltroCampo,
          materialVarianteId: s.materialVarianteId,
          candidatos: s.candidatos.map((c) => ({
            id: c.id,
            materiaPrimaId: c.materiaPrimaId,
            defaultVarianteId: c.defaultVarianteId,
            orden: c.orden,
            // Modo "todas": la lista fija se ignora y se usan todas las
            // variantes activas del material (resueltas en vivo). Una variante
            // nueva se absorbe sola sin re-guardar el producto.
            variantes: c.todasLasVariantes
              ? c.materiaPrima.variantes.map((v, i) => ({
                  varianteId: v.id,
                  orden: i,
                }))
              : c.variantes.map((cv) => ({
                  varianteId: cv.varianteId,
                  orden: cv.orden,
                })),
          })),
          formula: s.formula,
          cantidadFactor:
            s.cantidadFactor === null || s.cantidadFactor === undefined
              ? null
              : Number(s.cantidadFactor),
          mermaAdicionalPct: Number(s.mermaAdicionalPct ?? 0),
          cantidadBase: s.cantidadBase,
          fuenteMedida: s.fuenteMedida,
          aplicaMultiCaras: s.aplicaMultiCaras,
          materialVariante: s.materialVariante
            ? {
                id: s.materialVariante.id,
                sku: s.materialVariante.sku,
                activo: s.materialVariante.activo,
                materiaPrimaActiva:
                  s.materialVariante.materiaPrima?.activo ?? false,
                nombreVariante: s.materialVariante.nombreVariante,
                materiaPrimaId: s.materialVariante.materiaPrima?.id ?? null,
                materiaPrimaNombre:
                  s.materialVariante.materiaPrima?.nombre ?? null,
                canonicalMaterialKey:
                  s.materialVariante.materiaPrima?.canonicalMaterialKey ?? null,
                materiaPrimaTemplateId:
                  s.materialVariante.materiaPrima?.templateId ?? null,
                materiaPrimaTipoTecnico:
                  s.materialVariante.materiaPrima?.tipoTecnico ?? null,
                precioReferencia: precioMaterialEnMonedaCotizacion(
                  s.materialVariante,
                ),
                atributosVarianteJson: s.materialVariante
                  .atributosVarianteJson as Record<string, unknown> | null,
                unidadStock: materialPriceContext(s.materialVariante).unidadUso,
                contextoUnidades: materialPriceContext(s.materialVariante),
                subfamilia: s.materialVariante.materiaPrima?.subfamilia ?? null,
              }
            : undefined,
        })),
        cargosDirectosPaso: cp.cargosDirectosPaso.map((c) => ({
          id: c.id,
          cargoDirectoCatalogoId: c.cargoDirectoCatalogoId,
          nivelCodigo: c.nivelCodigo,
          modoActivacion: c.modoActivacion,
          condicionActivacionJson: c.condicionActivacionJson,
          configOverrideJson: c.configOverrideJson,
          aplicaMargenOverride: c.aplicaMargenOverride,
          catalogo: {
            codigo: c.cargoDirectoCatalogo.codigo,
            nombre: c.cargoDirectoCatalogo.nombre,
            modoCalculo: c.cargoDirectoCatalogo.modoCalculo,
            configJson: c.cargoDirectoCatalogo.configJson,
            aplicaMargen: c.cargoDirectoCatalogo.aplicaMargen,
          },
        })),
      });
    });

    await cargarPapelesMotorCopiado(
      this.prisma,
      tenantId,
      producto,
      rutaAlt.ruta,
      pasos,
    );
    await cargarAnilladoMotorCopiado(
      this.prisma,
      tenantId,
      producto,
      rutaAlt.ruta,
      pasos,
    );

    const pasoByRutaPasoId = new Map(
      pasos.map((paso) => [paso.rutaPasoId, paso] as const),
    );
    for (const paso of pasos) {
      for (const slot of paso.slots) {
        if (
          slot.modoSeleccion !== 'HEREDA_DE_PASO' ||
          !slot.heredaDeRutaPasoId ||
          !slot.heredaDeSlotCodigo
        ) {
          continue;
        }
        const pasoOrigen = pasoByRutaPasoId.get(slot.heredaDeRutaPasoId);
        const slotOrigen = pasoOrigen?.slots.find(
          (candidate) => candidate.slotCodigo === slot.heredaDeSlotCodigo,
        );
        if (pasoOrigen && slotOrigen) {
          slot.materialHeredado = { paso: pasoOrigen, slot: slotOrigen };
        }
      }
    }

    // G-F3 — Pasos extras inline: pasos puntuales de ESTA ruta alternativa del
    // producto (no de la ruta base reusable). Se cargan aparte y se insertan en
    // la secuencia según `insertarDespuesDeRutaPasoId` + `ordenInterno`.
    const pasosExtras = await this.cargarPasosExtras(
      tenantId,
      producto.id,
      rutaAlt.id,
    );
    const pasosConExtras = this.ordenarPasosProducto(
      pasos,
      pasosExtras,
      new Map(
        configPasosVersionados.map((cp) => [cp.rutaPasoId, cp.ordenFlujo]),
      ),
    );
    // Los pasos extra también pueden heredar el sustrato de un paso base. La
    // referencia vive en su JSON, pero se resuelve contra la secuencia final.
    const pasoFinalByRutaPasoId = new Map(
      pasosConExtras.map((paso) => [paso.rutaPasoId, paso] as const),
    );
    for (const paso of pasosConExtras) {
      for (const slot of paso.slots) {
        if (
          slot.modoSeleccion !== 'HEREDA_DE_PASO' ||
          !slot.heredaDeRutaPasoId ||
          !slot.heredaDeSlotCodigo
        ) {
          continue;
        }
        const pasoOrigen = pasoFinalByRutaPasoId.get(slot.heredaDeRutaPasoId);
        const slotOrigen = pasoOrigen?.slots.find(
          (candidate) => candidate.slotCodigo === slot.heredaDeSlotCodigo,
        );
        if (pasoOrigen && slotOrigen) {
          slot.materialHeredado = { paso: pasoOrigen, slot: slotOrigen };
        }
      }
    }

    return {
      productoId: producto.id,
      productoCodigo: producto.codigo,
      productoNombre: producto.nombre,
      unidadComercial: producto.unidadComercial,
      modoMedidas: producto.modoMedidas,
      dimensionesRequeridas: producto.dimensionesRequeridas,
      minimoComercialPolitica: producto.minimoComercialPolitica,
      minimoComercialCantidad: producto.minimoComercialCantidad
        ? Number(producto.minimoComercialCantidad)
        : null,
      minimoComercialBase:
        producto.minimoComercialBase === 'pliegos_impresos'
          ? 'pliegos_impresos'
          : 'cantidad_comercial',
      medidaDefaultAnchoMm: producto.medidaDefaultAnchoMm
        ? Number(producto.medidaDefaultAnchoMm)
        : null,
      medidaDefaultAltoMm: producto.medidaDefaultAltoMm
        ? Number(producto.medidaDefaultAltoMm)
        : null,
      medidaDefaultProfundidadMm: producto.medidaDefaultProfundidadMm
        ? Number(producto.medidaDefaultProfundidadMm)
        : null,
      precioConfigJson: producto.precioConfigJson,
      atributosComercialesJson: producto.atributosComercialesJson,
      rutaAlternativaId: rutaAlt.id,
      rutaAlternativaNombre: rutaAlt.nombre,
      rutaId: rutaAlt.ruta.id,
      rutaVersion: rutaAlt.rutaVersion,
      rutaCodigo: rutaAlt.ruta.codigo,
      rutaNombre: rutaAlt.ruta.nombre,
      pasos: pasosConExtras,
      cargosDirectosCotizacion: producto.cargosDirectosCotizacion.map((c) => ({
        id: c.id,
        cargoDirectoCatalogoId: c.cargoDirectoCatalogoId,
        modoActivacion: c.modoActivacion,
        condicionActivacionJson: c.condicionActivacionJson,
        configOverrideJson: c.configOverrideJson,
        aplicaMargenOverride: c.aplicaMargenOverride,
        catalogo: {
          codigo: c.cargoDirectoCatalogo.codigo,
          nombre: c.cargoDirectoCatalogo.nombre,
          modoCalculo: c.cargoDirectoCatalogo.modoCalculo,
          configJson: c.cargoDirectoCatalogo.configJson,
          aplicaMargen: c.cargoDirectoCatalogo.aplicaMargen,
        },
      })),
    };
  }

  private parseRutaVersionSnapshot(snapshotJson: unknown): Array<{
    id?: string;
    orden: number;
    familiaCodigo: string;
  }> {
    const snapshot = snapshotJson as { pasos?: unknown[] } | null;
    if (!snapshot || !Array.isArray(snapshot.pasos)) return [];

    type SnapshotPaso = { id?: string; orden: number; familiaCodigo: string };
    return snapshot.pasos
      .map((paso) => {
        const item = paso as Record<string, unknown>;
        const orden = typeof item.orden === 'number' ? item.orden : null;
        const familiaCodigo =
          typeof item.familiaCodigo === 'string'
            ? item.familiaCodigo
            : typeof item.familia === 'string'
              ? item.familia
              : null;
        if (orden == null || !familiaCodigo) return null;
        const parsed: SnapshotPaso = {
          id: typeof item.id === 'string' ? item.id : undefined,
          orden,
          familiaCodigo,
        };
        return parsed;
      })
      .filter((item): item is SnapshotPaso => item !== null);
  }

  // ==========================================================================
  // G-F3 — PASOS EXTRAS INLINE
  // ==========================================================================

  /**
   * Carga los pasos extras activos de una ruta alternativa (con su máquina,
   * perfil y centro de costo) y los mapea a `PasoCargado` con metadata de
   * posición. Los extras viven en el producto pero se resuelven por ruta.
   */
  private async cargarPasosExtras(
    tenantId: string,
    productoId: string,
    rutaAlternativaId: string,
  ): Promise<
    Array<{
      paso: PasoCargado;
      insertarDespuesDeRutaPasoId: string | null;
      ordenInterno: number;
      ordenFlujo: number | null;
    }>
  > {
    const rows = await this.prisma.productoPasoExtra.findMany({
      where: { tenantId, productoId, rutaAlternativaId, activo: true },
      orderBy: { ordenInterno: 'asc' },
      include: {
        maquinaM1: {
          include: {
            centroCostoPrincipal: { select: { id: true, nombre: true } },
            perfilesOperativos: true,
            componentesDesgaste: {
              where: { activo: true },
              include: {
                materiaPrimaVariante: {
                  include: {
                    materiaPrima: {
                      select: {
                        activo: true,
                        unidadStock: true,
                        unidadUso: true,
                        unidadCompra: true,
                        templateId: true,
                      },
                    },
                  },
                },
              },
            },
            consumibles: {
              where: { activo: true },
              include: {
                materiaPrimaVariante: {
                  include: {
                    materiaPrima: {
                      select: {
                        nombre: true,
                        activo: true,
                        unidadStock: true,
                        unidadUso: true,
                        unidadCompra: true,
                        templateId: true,
                        tipoTecnico: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
        perfilM1: true,
        centroCosto: { select: { id: true, codigo: true, nombre: true } },
      },
    });

    // Sub-fase 3: los cargos de paso de un extra viven en configCargosDirectosJson
    // (sólo ids). Hidratamos los catálogos referenciados en una sola query.
    const cargoCatalogoIds = new Set<string>();
    for (const row of rows) {
      for (const c of this.parsePasoExtraCargos(row.configCargosDirectosJson)) {
        if (c.cargoDirectoCatalogoId)
          cargoCatalogoIds.add(c.cargoDirectoCatalogoId);
      }
    }
    const catalogos = cargoCatalogoIds.size
      ? await this.prisma.cargoDirectoCatalogo.findMany({
          where: { tenantId, id: { in: [...cargoCatalogoIds] }, activo: true },
        })
      : [];
    const catalogoMap = new Map(catalogos.map((c) => [c.id, c]));

    // M-2 en extras: las candidatas viven en configMaquinasCandidatasJson
    // (sólo ids). Hidratamos las máquinas referenciadas en una sola query,
    // con el mismo include que la M-1 (perfiles + consumibles + centro).
    const candidataMaquinaIds = new Set<string>();
    for (const row of rows) {
      for (const c of this.parsePasoExtraCandidatas(
        row.configMaquinasCandidatasJson,
      )) {
        if (c.maquinaId) candidataMaquinaIds.add(c.maquinaId);
      }
    }
    const candidataMaquinas = candidataMaquinaIds.size
      ? await this.prisma.maquina.findMany({
          where: {
            tenantId,
            id: { in: [...candidataMaquinaIds] },
            ...MAQUINA_DISPONIBLE_WHERE,
          },
          include: {
            centroCostoPrincipal: { select: { id: true, nombre: true } },
            perfilesOperativos: true,
            componentesDesgaste: {
              where: { activo: true },
              include: {
                materiaPrimaVariante: {
                  include: {
                    materiaPrima: {
                      select: {
                        activo: true,
                        unidadStock: true,
                        unidadUso: true,
                        unidadCompra: true,
                        templateId: true,
                      },
                    },
                  },
                },
              },
            },
            consumibles: {
              where: { activo: true },
              include: {
                materiaPrimaVariante: {
                  include: {
                    materiaPrima: {
                      select: {
                        nombre: true,
                        activo: true,
                        unidadStock: true,
                        unidadUso: true,
                        unidadCompra: true,
                        templateId: true,
                        tipoTecnico: true,
                      },
                    },
                  },
                },
              },
            },
          },
        })
      : [];
    const candidataMaquinaMap = new Map(
      candidataMaquinas.map((m) => [m.id, m]),
    );

    for (const row of rows) {
      if (row.maquinaM1 && !this.maquinaDisponible(row.maquinaM1)) {
        throw new MotorCotizacionError(
          'maquina_configurada_no_disponible',
          `La máquina configurada en el paso extra "${row.nombreVisible}" no está activa, lista o disponible.`,
          'Elegir una máquina activa y con configuración lista para este paso.',
          { pasoExtraId: row.id, maquinaId: row.maquinaM1Id },
        );
      }
      if (row.perfilM1 && !row.perfilM1.activo) {
        throw new MotorCotizacionError(
          'perfil_configurado_no_disponible',
          `El perfil configurado en el paso extra "${row.nombreVisible}" ya no está activo.`,
          'Elegir un perfil operativo activo para este paso.',
          { pasoExtraId: row.id, perfilId: row.perfilM1Id },
        );
      }
    }

    return Promise.all(
      rows.map(async (row) => ({
        paso: await this.mapPasoExtraToPasoCargado(
          row,
          tenantId,
          catalogoMap,
          candidataMaquinaMap,
        ),
        insertarDespuesDeRutaPasoId: row.insertarDespuesDeRutaPasoId,
        ordenInterno: row.ordenInterno,
        ordenFlujo: row.ordenFlujo,
      })),
    );
  }

  /** Parseo defensivo de configMaquinasCandidatasJson de un paso extra. */
  private parsePasoExtraCandidatas(json: unknown): PasoExtraCandidataJson[] {
    return Array.isArray(json) ? (json as PasoExtraCandidataJson[]) : [];
  }

  private maquinaDisponible(maquina: {
    activo: boolean;
    estado: string;
    estadoConfiguracion: string;
  }): boolean {
    return (
      maquina.activo &&
      maquina.estado === 'ACTIVA' &&
      maquina.estadoConfiguracion === 'LISTA'
    );
  }

  /** Parseo defensivo de configSlotsMaterialesJson de un paso extra. */
  private parsePasoExtraSlots(json: unknown): PasoExtraSlotJson[] {
    return Array.isArray(json) ? (json as PasoExtraSlotJson[]) : [];
  }

  /** Parseo defensivo de configCargosDirectosJson de un paso extra. */
  private parsePasoExtraCargos(json: unknown): PasoExtraCargoJson[] {
    return Array.isArray(json) ? (json as PasoExtraCargoJson[]) : [];
  }

  /** Mapea un ProductoPasoExtra (con includes) al shape `PasoCargado`. */
  private async mapPasoExtraToPasoCargado(
    row: Prisma.ProductoPasoExtraGetPayload<{
      include: {
        maquinaM1: {
          include: {
            centroCostoPrincipal: { select: { id: true; nombre: true } };
            perfilesOperativos: true;
            componentesDesgaste: {
              include: {
                materiaPrimaVariante: {
                  include: {
                    materiaPrima: {
                      select: {
                        activo: true;
                        unidadStock: true;
                        unidadUso: true;
                        unidadCompra: true;
                        templateId: true;
                      };
                    };
                  };
                };
              };
            };
            consumibles: {
              include: {
                materiaPrimaVariante: {
                  include: {
                    materiaPrima: {
                      select: {
                        nombre: true;
                        activo: true;
                        unidadStock: true;
                        unidadUso: true;
                        templateId: true;
                        tipoTecnico: true;
                      };
                    };
                  };
                };
              };
            };
          };
        };
        perfilM1: true;
        centroCosto: { select: { id: true; codigo: true; nombre: true } };
      };
    }>,
    tenantId: string,
    catalogoMap: Map<
      string,
      {
        id: string;
        codigo: string;
        nombre: string;
        modoCalculo: string;
        configJson: unknown;
        aplicaMargen: boolean;
      }
    >,
    candidataMaquinaMap: Map<
      string,
      Prisma.MaquinaGetPayload<{
        include: {
          centroCostoPrincipal: { select: { id: true; nombre: true } };
          perfilesOperativos: true;
          componentesDesgaste: {
            include: {
              materiaPrimaVariante: {
                include: {
                  materiaPrima: {
                    select: {
                      activo: true;
                      unidadStock: true;
                      unidadUso: true;
                      unidadCompra: true;
                      templateId: true;
                    };
                  };
                };
              };
            };
          };
          consumibles: {
            include: {
              materiaPrimaVariante: {
                include: {
                  materiaPrima: {
                    select: {
                      nombre: true;
                      activo: true;
                      unidadStock: true;
                      unidadUso: true;
                      templateId: true;
                      tipoTecnico: true;
                    };
                  };
                };
              };
            };
          };
        };
      }>
    >,
  ): Promise<PasoCargado> {
    const maquina = row.maquinaM1;
    const perfil = row.perfilM1;
    const slots = await this.buildSlotsPasoExtra(
      tenantId,
      row.id,
      row.configSlotsMaterialesJson,
    );
    const cargosDirectosPaso = this.buildCargosPasoExtra(
      row.id,
      row.configCargosDirectosJson,
      catalogoMap,
    );
    const maquinasCandidatas = this.buildCandidatasPasoExtra(
      row.id,
      row.configMaquinasCandidatasJson,
      candidataMaquinaMap,
    );
    // E.1 — defaults declarados de la familia del extra (fallback vivo).
    const defaultsFamilia = (
      await this.cargarDefaultsFamilias(tenantId, [row.familiaCodigo])
    ).get(row.familiaCodigo);
    return aplicarCentroDefault({
      // El extra no tiene RutaPaso ni ConfigPaso: usamos su propio id como
      // identificador sintético (único) para overrides/snapshots/tecnología.
      rutaPasoId: row.id,
      defaultsFamilia,
      rutaPasoOrden: 0, // se renumera al insertar en la secuencia final
      familiaCodigo: row.familiaCodigo,
      nombreVisible: row.nombreVisible,
      configPasoId: row.id,
      modoActivacion: row.modoActivacion,
      condicionActivacionJson: row.condicionActivacionJson,
      modoTiempo: row.modoTiempo,
      mecanismoCantidad: row.mecanismoCantidad,
      mecanismoCantidadConfigJson: row.mecanismoCantidadConfigJson,
      multiplicadoresActivos: row.multiplicadoresActivos,
      paramsPasoJson: row.paramsPasoJson,
      maquinaM1Id: row.maquinaM1Id,
      perfilM1Id: row.perfilM1Id,
      centroCostoId: row.maquinaM1Id ? null : row.centroCostoId,
      setupOverrideMin: row.setupOverrideMin
        ? Number(row.setupOverrideMin)
        : null,
      cleanupOverrideMin: row.cleanupOverrideMin
        ? Number(row.cleanupOverrideMin)
        : null,
      tiempoFijoOverrideMin: row.tiempoFijoOverrideMin
        ? Number(row.tiempoFijoOverrideMin)
        : null,
      // Los pasos extra no tienen dotación configurable → 1 (default del motor).
      maquina: maquina
        ? {
            id: maquina.id,
            codigo: maquina.codigo,
            nombre: maquina.nombre,
            plantilla: maquina.plantilla,
            espesorMaximo: maquina.espesorMaximo != null ? Number(maquina.espesorMaximo) : null,
            anchoUtil: maquina.anchoUtil ? Number(maquina.anchoUtil) : null,
            largoUtil: maquina.largoUtil ? Number(maquina.largoUtil) : null,
            centroCostoPrincipalId: maquina.centroCostoPrincipalId,
            centroCostoPrincipalNombre:
              maquina.centroCostoPrincipal?.nombre ?? null,
            parametrosTecnicosJson: maquina.parametrosTecnicosJson as Record<
              string,
              unknown
            > | null,
            consumibles: maquina.consumibles.map((c) =>
              this.toConsumibleCargado(c),
            ),
            componentesDesgaste: maquina.componentesDesgaste.map((d) =>
              this.toComponenteDesgasteCargado(d),
            ),
          }
        : undefined,
      perfil: perfil
        ? {
            id: perfil.id,
            nombre: perfil.nombre,
            tipoPerfil: perfil.tipoPerfil,
            productivityValue: perfil.productivityValue
              ? Number(perfil.productivityValue)
              : null,
            productivityUnit: perfil.productivityUnit,
            setupMin: perfil.setupMin ? Number(perfil.setupMin) : null,
            cleanupMin: perfil.cleanupMin ? Number(perfil.cleanupMin) : null,
            feedReloadMin: perfil.feedReloadMin
              ? Number(perfil.feedReloadMin)
              : null,
            detalleJson: perfil.detalleJson,
          }
        : undefined,
      centroCosto:
        !row.maquinaM1Id && row.centroCosto
          ? {
              id: row.centroCosto.id,
              codigo: row.centroCosto.codigo,
              nombre: row.centroCosto.nombre,
            }
          : undefined,
      perfilesDisponibles: maquina?.perfilesOperativos.map((p) => ({
        id: p.id,
        nombre: p.nombre,
        tipoPerfil: p.tipoPerfil,
        activo: p.activo,
        productivityValue: p.productivityValue
          ? Number(p.productivityValue)
          : null,
        productivityUnit: p.productivityUnit,
        setupMin: p.setupMin ? Number(p.setupMin) : null,
        cleanupMin: p.cleanupMin ? Number(p.cleanupMin) : null,
        feedReloadMin: p.feedReloadMin ? Number(p.feedReloadMin) : null,
        detalleJson: p.detalleJson,
      })),
      maquinasCandidatas,
      slots,
      cargosDirectosPaso,
    });
  }

  private async cargarPasosInternosCompuestos(
    tenantId: string,
    snapshot: unknown,
  ): Promise<PasoCargado[]> {
    if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
      return [];
    }
    const raw = (snapshot as Record<string, unknown>).pasos;
    if (!Array.isArray(raw)) return [];
    const pasos = raw.flatMap((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
      const paso = item as Record<string, unknown>;
      const configuracion = paso.configuracion;
      if (
        !configuracion ||
        typeof configuracion !== 'object' ||
        Array.isArray(configuracion) ||
        typeof (configuracion as Record<string, unknown>).contenedorClave !==
          'string' ||
        typeof paso.clave !== 'string' ||
        typeof paso.familiaCodigo !== 'string'
      ) {
        return [];
      }
      return [
        {
          clave: paso.clave,
          nombre: typeof paso.nombre === 'string' ? paso.nombre : paso.clave,
          familiaCodigo: paso.familiaCodigo,
          orden: Number(paso.orden ?? 0),
          configuracion: configuracion as Record<string, unknown>,
          slots: Array.isArray(paso.slots) ? paso.slots : [],
        },
      ];
    });
    if (!pasos.length) return [];

    const maquinaInclude = {
      centroCostoPrincipal: { select: { id: true, nombre: true } },
      perfilesOperativos: true,
      componentesDesgaste: {
        where: { activo: true },
        include: {
          materiaPrimaVariante: {
            include: {
              materiaPrima: {
                select: {
                  activo: true,
                  unidadStock: true,
                  unidadUso: true,
                  unidadCompra: true,
                  templateId: true,
                },
              },
            },
          },
        },
      },
      consumibles: {
        where: { activo: true },
        include: {
          materiaPrimaVariante: {
            include: {
              materiaPrima: {
                select: {
                  nombre: true,
                  activo: true,
                  unidadStock: true,
                  unidadUso: true,
                  unidadCompra: true,
                  templateId: true,
                  tipoTecnico: true,
                },
              },
            },
          },
        },
      },
    } satisfies Prisma.MaquinaInclude;

    return Promise.all(
      pasos.map(async (item) => {
        const cfg = item.configuracion;
        const maquinaM1Id =
          typeof cfg.maquinaM1Id === 'string' ? cfg.maquinaM1Id : null;
        const perfilM1Id =
          typeof cfg.perfilM1Id === 'string' ? cfg.perfilM1Id : null;
        const centroCostoId =
          typeof cfg.centroCostoId === 'string' ? cfg.centroCostoId : null;
        const candidatas = Array.isArray(cfg.maquinasCandidatas)
          ? cfg.maquinasCandidatas
          : [];
        const candidataIds = candidatas.flatMap((candidate) => {
          if (!candidate || typeof candidate !== 'object') return [];
          const id = (candidate as Record<string, unknown>).maquinaId;
          return typeof id === 'string' ? [id] : [];
        });
        const [maquinaM1, perfilM1, centroCosto, maquinasCandidatas] =
          await Promise.all([
            maquinaM1Id
              ? this.prisma.maquina.findFirst({
                  where: { id: maquinaM1Id, tenantId },
                  include: maquinaInclude,
                })
              : null,
            perfilM1Id
              ? this.prisma.maquinaPerfilOperativo.findFirst({
                  where: { id: perfilM1Id, tenantId },
                })
              : null,
            centroCostoId
              ? this.prisma.centroCosto.findFirst({
                  where: { id: centroCostoId, tenantId },
                  select: { id: true, codigo: true, nombre: true },
                })
              : null,
            candidataIds.length
              ? this.prisma.maquina.findMany({
                  where: { id: { in: candidataIds }, tenantId },
                  include: maquinaInclude,
                })
              : [],
          ]);
        const candidataMap = new Map(
          maquinasCandidatas.map((maquina) => [maquina.id, maquina]),
        );
        const row = {
          id: item.clave,
          familiaCodigo: item.familiaCodigo,
          nombreVisible: item.nombre,
          modoActivacion:
            typeof cfg.modoActivacion === 'string'
              ? cfg.modoActivacion
              : 'OBLIGATORIO',
          condicionActivacionJson: cfg.condicionActivacionJson ?? null,
          modoTiempo:
            typeof cfg.modoTiempo === 'string' ? cfg.modoTiempo : null,
          mecanismoCantidad:
            typeof cfg.mecanismoCantidad === 'string'
              ? cfg.mecanismoCantidad
              : null,
          mecanismoCantidadConfigJson: cfg.mecanismoCantidadConfigJson ?? null,
          multiplicadoresActivos: Array.isArray(cfg.multiplicadoresActivos)
            ? cfg.multiplicadoresActivos.filter(
                (value): value is string => typeof value === 'string',
              )
            : [],
          paramsPasoJson: cfg.paramsPasoJson ?? null,
          maquinaM1Id,
          perfilM1Id,
          centroCostoId,
          setupOverrideMin: cfg.setupOverrideMin ?? null,
          cleanupOverrideMin: cfg.cleanupOverrideMin ?? null,
          tiempoFijoOverrideMin: cfg.tiempoFijoOverrideMin ?? null,
          configSlotsMaterialesJson: item.slots,
          configMaquinasCandidatasJson: candidatas,
          configCargosDirectosJson: [],
          maquinaM1,
          perfilM1,
          centroCosto,
        };
        const cargado = await this.mapPasoExtraToPasoCargado(
          row as never,
          tenantId,
          new Map(),
          candidataMap,
        );
        return {
          ...cargado,
          rutaPasoOrden: item.orden,
          contenedorClave:
            typeof cfg.contenedorClave === 'string'
              ? cfg.contenedorClave
              : null,
          pasoInternoCodigo:
            typeof cfg.pasoInternoCodigo === 'string'
              ? cfg.pasoInternoCodigo
              : null,
          componentesCodigos: Array.isArray(cfg.componentesCodigos)
            ? cfg.componentesCodigos.filter(
                (value): value is string => typeof value === 'string',
              )
            : [],
          dotacionOperarios: Number(cfg.dotacionOperarios ?? 1),
          requiereRutaPasoIds: Array.isArray(cfg.requiereCodigos)
            ? cfg.requiereCodigos.filter(
                (value): value is string => typeof value === 'string',
              )
            : [],
          tercerizado: cfg.tercerizado === true,
          proveedorId:
            typeof cfg.proveedorId === 'string' ? cfg.proveedorId : null,
          fuenteCostoTercerizado:
            typeof cfg.fuenteCostoTercerizado === 'string'
              ? cfg.fuenteCostoTercerizado
              : null,
          tercerizadoConfigJson: cfg.tercerizadoConfigJson ?? null,
          plazoProveedorDias:
            cfg.plazoProveedorDias == null
              ? null
              : Number(cfg.plazoProveedorDias),
          tercerizadoEntradas: Array.isArray(cfg.tercerizadoEntradas)
            ? (cfg.tercerizadoEntradas as PasoCargado['tercerizadoEntradas'])
            : [],
        };
      }),
    );
  }

  /**
   * E.1 — Carga los defaults declarados (FamiliaPasoDefaults) de un set de
   * familias, con el centro de costo resuelto para display/tarifa. Devuelve
   * un mapa por familiaCodigo (código del catálogo o UUID tenant).
   */
  private async cargarDefaultsFamilias(
    tenantId: string,
    familiaCodigos: string[],
  ): Promise<Map<string, DefaultsFamiliaPaso>> {
    const codigos = [...new Set(familiaCodigos)];
    if (codigos.length === 0) return new Map();
    const rows = await this.prisma.familiaPasoDefaults.findMany({
      where: { tenantId, familiaCodigo: { in: codigos } },
      include: {
        centroCosto: { select: { id: true, codigo: true, nombre: true } },
      },
    });
    return new Map(
      rows.map((r) => [
        r.familiaCodigo,
        {
          centroCostoId: r.centroCostoId,
          centroCostoCodigo: r.centroCosto?.codigo ?? null,
          centroCostoNombre: r.centroCosto?.nombre ?? null,
          productividadHora:
            r.productividadHora != null ? Number(r.productividadHora) : null,
          tiempoFijoMin:
            r.tiempoFijoMin != null ? Number(r.tiempoFijoMin) : null,
          demasiaMm: r.demasiaMm != null ? Number(r.demasiaMm) : null,
          solapePanelMm:
            r.solapePanelMm != null ? Number(r.solapePanelMm) : null,
        },
      ]),
    );
  }

  /**
   * M-2 en extras — reconstruye las `maquinasCandidatas` de un paso extra
   * desde su `configMaquinasCandidatasJson` + las máquinas hidratadas.
   * Mismo shape que las candidatas normalizadas de ProductoConfigPaso, así
   * `resolverMaquinaM2` opera idéntico (preferida primero, override del
   * comercial vía `maquinaSeleccionada_${extraId}`). Descarta candidatas
   * cuya máquina no exista o esté inactiva.
   */
  private buildCandidatasPasoExtra(
    pasoExtraId: string,
    json: unknown,
    candidataMaquinaMap: Map<
      string,
      Prisma.MaquinaGetPayload<{
        include: {
          centroCostoPrincipal: { select: { id: true; nombre: true } };
          perfilesOperativos: true;
          componentesDesgaste: {
            include: {
              materiaPrimaVariante: {
                include: {
                  materiaPrima: {
                    select: {
                      activo: true;
                      unidadStock: true;
                      unidadUso: true;
                      unidadCompra: true;
                      templateId: true;
                    };
                  };
                };
              };
            };
          };
          consumibles: {
            include: {
              materiaPrimaVariante: {
                include: {
                  materiaPrima: {
                    select: {
                      nombre: true;
                      activo: true;
                      unidadStock: true;
                      unidadUso: true;
                      templateId: true;
                      tipoTecnico: true;
                    };
                  };
                };
              };
            };
          };
        };
      }>
    >,
  ): NonNullable<PasoCargado['maquinasCandidatas']> {
    const toPerfil = (p: {
      id: string;
      nombre: string;
      tipoPerfil: string | null;
      activo: boolean;
      productivityValue: Prisma.Decimal | null;
      productivityUnit: string | null;
      setupMin: Prisma.Decimal | null;
      cleanupMin: Prisma.Decimal | null;
      feedReloadMin: Prisma.Decimal | null;
      detalleJson: unknown;
    }) => ({
      id: p.id,
      nombre: p.nombre,
      tipoPerfil: p.tipoPerfil,
      activo: p.activo,
      productivityValue: p.productivityValue
        ? Number(p.productivityValue)
        : null,
      productivityUnit: p.productivityUnit,
      setupMin: p.setupMin ? Number(p.setupMin) : null,
      cleanupMin: p.cleanupMin ? Number(p.cleanupMin) : null,
      feedReloadMin: p.feedReloadMin ? Number(p.feedReloadMin) : null,
      detalleJson: p.detalleJson,
    });

    return this.parsePasoExtraCandidatas(json)
      .flatMap((c, i) => {
        const maquina = candidataMaquinaMap.get(c.maquinaId);
        if (!maquina) return [];
        const perfilDefault = c.perfilDefaultId
          ? (maquina.perfilesOperativos.find(
              (p) => p.id === c.perfilDefaultId,
            ) ?? null)
          : null;
        return [
          {
            id: `${pasoExtraId}:cand:${i}`,
            maquinaId: c.maquinaId,
            perfilDefaultId: c.perfilDefaultId ?? null,
            perfilDefaultPorModo: c.perfilDefaultPorModo ?? null,
            modoColorAllowedModes: c.modoColorAllowedModes ?? [],
            esPreferida: c.esPreferida ?? false,
            orden: c.orden ?? i,
            maquina: {
              id: maquina.id,
              codigo: maquina.codigo,
              nombre: maquina.nombre,
              plantilla: maquina.plantilla,
              espesorMaximo: maquina.espesorMaximo != null ? Number(maquina.espesorMaximo) : null,
            anchoUtil: maquina.anchoUtil ? Number(maquina.anchoUtil) : null,
              largoUtil: maquina.largoUtil ? Number(maquina.largoUtil) : null,
              centroCostoPrincipalId: maquina.centroCostoPrincipalId,
              centroCostoPrincipalNombre:
                maquina.centroCostoPrincipal?.nombre ?? null,
              parametrosTecnicosJson: maquina.parametrosTecnicosJson as Record<
                string,
                unknown
              > | null,
              consumibles: maquina.consumibles.map((con) =>
                this.toConsumibleCargado(con),
              ),
              componentesDesgaste: maquina.componentesDesgaste.map((d) =>
                this.toComponenteDesgasteCargado(d),
              ),
            },
            perfilesOperativos: maquina.perfilesOperativos.map(toPerfil),
            perfilDefault: perfilDefault ? toPerfil(perfilDefault) : null,
          },
        ];
      })
      .sort(
        (a, b) =>
          Number(b.esPreferida) - Number(a.esPreferida) || a.orden - b.orden,
      );
  }

  /**
   * Sub-fase 3 — reconstruye los `SlotCargado[]` de un paso extra desde su
   * `configSlotsMaterialesJson`. Para HARDCODED hidrata la variante concreta
   * (precio/atributos) por id; los candidatos se hidratan on-demand en
   * `resolverMaterialSlot` durante la cotización.
   */
  /** Ids de las variantes ACTIVAS de un material, en vivo. Para el modo
   *  `todasLasVariantes` de un candidato (absorbe variantes nuevas solo). */
  private async varianteIdsActivas(
    tenantId: string,
    materiaPrimaId: string,
  ): Promise<string[]> {
    const variantes = await this.prisma.materiaPrimaVariante.findMany({
      where: { materiaPrimaId, activo: true, materiaPrima: { tenantId } },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });
    return variantes.map((v) => v.id);
  }

  private async buildSlotsPasoExtra(
    tenantId: string,
    pasoExtraId: string,
    json: unknown,
  ): Promise<SlotCargado[]> {
    const slotsJson = this.parsePasoExtraSlots(json);
    return Promise.all(
      slotsJson.map(async (s, i) => {
        const materialVariante =
          s.modoSeleccion === 'HARDCODED' && s.materialVarianteId
            ? ((await this.cargarVariantePorId(
                tenantId,
                s.materialVarianteId,
              )) ?? undefined)
            : undefined;
        return {
          id: `${pasoExtraId}:slot:${i}`,
          slotCodigo: s.slotCodigo,
          slotNombre: s.slotNombre ?? null,
          slotRol: s.slotRol ?? null,
          modoSeleccion: s.modoSeleccion,
          heredaDeRutaPasoId: s.heredaDeRutaPasoId ?? null,
          heredaDeSlotCodigo: s.heredaDeSlotCodigo ?? null,
          criterioMotorAuto: s.criterioMotorAuto ?? null,
          politicaStock: s.politicaStock ?? 'TODAS',
          criterioInputCampo: s.criterioInputCampo ?? null,
          criterioMaterialCampo: s.criterioMaterialCampo ?? null,
          criterioFiltroCampo: s.criterioFiltroCampo ?? null,
          materialVarianteId: s.materialVarianteId ?? null,
          candidatos: await Promise.all(
            (s.candidatos ?? []).map(async (c, ci) => {
              // Modo "todas": lista viva de variantes activas del material.
              const varianteIds = c.todasLasVariantes
                ? await this.varianteIdsActivas(tenantId, c.materiaPrimaId)
                : (c.varianteIds ?? []);
              return {
                id: `${pasoExtraId}:slot:${i}:cand:${ci}`,
                materiaPrimaId: c.materiaPrimaId,
                defaultVarianteId: c.defaultVarianteId ?? null,
                orden: c.orden ?? ci,
                variantes: varianteIds.map((vid, vi) => ({
                  varianteId: vid,
                  orden: vi,
                })),
              };
            }),
          ),
          formula: s.formula ?? '',
          cantidadFactor:
            s.cantidadFactor === undefined ? null : s.cantidadFactor,
          mermaAdicionalPct: Number(s.mermaAdicionalPct ?? 0),
          cantidadBase: s.cantidadBase ?? null,
          fuenteMedida: s.fuenteMedida ?? null,
          aplicaMultiCaras: s.aplicaMultiCaras ?? false,
          materialVariante,
        };
      }),
    );
  }

  /**
   * Sub-fase 3 — reconstruye los `CargoPasoCargado[]` de un paso extra desde su
   * `configCargosDirectosJson`, usando el catálogo ya hidratado. Descarta
   * cargos cuyo catálogo no exista/esté inactivo.
   */
  private buildCargosPasoExtra(
    pasoExtraId: string,
    json: unknown,
    catalogoMap: Map<
      string,
      {
        id: string;
        codigo: string;
        nombre: string;
        modoCalculo: string;
        configJson: unknown;
        aplicaMargen: boolean;
      }
    >,
  ): CargoPasoCargado[] {
    return this.parsePasoExtraCargos(json).flatMap((c, i) => {
      const cat = catalogoMap.get(c.cargoDirectoCatalogoId);
      if (!cat) return [];
      return [
        {
          id: `${pasoExtraId}:cargo:${i}`,
          cargoDirectoCatalogoId: c.cargoDirectoCatalogoId,
          nivelCodigo: c.nivelCodigo ?? null,
          modoActivacion: c.modoActivacion,
          condicionActivacionJson: c.condicionActivacionJson ?? null,
          configOverrideJson: c.configOverrideJson ?? null,
          aplicaMargenOverride: c.aplicaMargenOverride ?? null,
          catalogo: {
            codigo: cat.codigo,
            nombre: cat.nombre,
            modoCalculo: cat.modoCalculo,
            configJson: cat.configJson,
            aplicaMargen: cat.aplicaMargen,
          },
        },
      ];
    });
  }

  /**
   * Inserta los pasos extras en la secuencia de pasos base según su posición
   * (`insertarDespuesDeRutaPasoId`: null = al inicio; UUID = después de ese
   * RutaPaso) y `ordenInterno`. Renumera `rutaPasoOrden` 1..N sobre la
   * secuencia final (es sólo display/output, no afecta la ejecución).
   */
  private insertarPasosExtras(
    pasos: PasoCargado[],
    extras: Array<{
      paso: PasoCargado;
      insertarDespuesDeRutaPasoId: string | null;
      ordenInterno: number;
    }>,
  ): PasoCargado[] {
    return insertarPasosExtrasEnSecuencia(pasos, extras);
  }

  private ordenarPasosProducto(
    pasos: PasoCargado[],
    extras: Array<{
      paso: PasoCargado;
      insertarDespuesDeRutaPasoId: string | null;
      ordenInterno: number;
      ordenFlujo: number | null;
    }>,
    ordenBase: Map<string, number | null>,
  ): PasoCargado[] {
    return ordenarPasosConExtras(pasos, extras, ordenBase);
  }
}
