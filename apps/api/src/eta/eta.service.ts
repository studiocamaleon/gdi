import { loteTableroSelect } from '../ordenes-trabajo/tablero-contexto-lote';
import { textoErrorLog } from '../common/log-seguro';
import { CapacidadesEmpresaService } from '../suscripciones/capacidades-empresa.service';
import {
  sincronizarAsignaciones,
  type SimuladorAsignacion,
} from './asignacion-automatica';
import { personalFijoDelPaso } from '../produccion/asignacion-personal';
import { recuperarDemandasHistoricas } from './demanda-historica';
import {
  aplicarOperacionMaquina,
  leerDemandaHumana,
  leerModoOperacionMaquina,
  type ModoOperacionMaquina,
  type DemandaHumana,
} from './motor/demanda-humana';
import { admitePasoSinMaquina } from '../productos-servicios/pasos/ruteo-maquina';
import { agregarEtaEntregas, descendientesEntrega } from './eta-lotes-entrega';
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { CurrentAuth } from '../auth/auth.types';
import { PrismaService } from '../prisma/prisma.service';
import { bloquearCupoUsuarios } from '../suscripciones/cupos-usuarios';
import { ProduccionService } from '../produccion/produccion.service';
import { regionalDelTenant } from '../common/regional';
import { resolverTecnologiaMaquina } from '../common/tecnologia-maquina';
import { claveFechaEnZona } from '../common/zona';
import { finExclusivo, type Rango } from '../reportes/periodo';
import { resolverFamilia } from '../productos-servicios/pasos/familias';
import {
  descomponerCiclo,
  evaluarSesgoFamilias,
  resumirPrecision,
  type FilaSesgo,
} from './metricas';
import {
  construirSnapshotsEstacion,
  construirSnapshotsItem,
  type EstacionInfo,
} from './snapshots';
import type { Estacion } from './motor/estaciones-tipos';
import {
  simularFlujo,
  type ResultadoSimulacion,
} from './motor/flujo-produccion';
import type {
  TableroItemData,
  TableroPasoData,
  TableroPasoEstado,
} from './motor/tablero-tipos';

/** Órdenes que viven en el Tablero: emitidas y todavía no terminadas. */
const ESTADOS_TABLERO = ['pendiente', 'produccion'];

/**
 * Captura y explotación de las métricas históricas del ETA (F1: promesa +
 * cierre). Corre el motor de flujo EN EL BACKEND — el mismo scheduler que el
 * front, portado en ./motor — y congela la predicción en los hitos, para que
 * después se pueda medir contra la realidad.
 * Ver docs/eta-metricas-historicas-diseno.md
 */
@Injectable()
export class EtaService {
  private readonly logger = new Logger(EtaService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly produccion: ProduccionService,
    private readonly capacidades: CapacidadesEmpresaService = new CapacidadesEmpresaService(
      prisma,
    ),
  ) {}

  async sincronizarAsignaciones(
    tenantId: string,
    simular?: SimuladorAsignacion,
  ) {
    if (
      !(await this.capacidades.puedeOperar(tenantId, 'asignacion_automatica'))
    )
      return;
    return sincronizarAsignaciones(
      this.prisma,
      tenantId,
      (db) =>
        this.contextoSimulacion(tenantId, db, false, 'asignacion_automatica'),
      this.capacidades,
      simular,
    );
  }

  // ── Ensamblado de entradas + corrida del motor ─────────────────────────

  /** Arma las 5 entradas desde la DB y corre la simulación de todo el taller. */
  async correr(tenantId: string, incluirTraza = true, contexto?: Awaited<ReturnType<EtaService['contextoSimulacion']>>,
    simular: SimuladorAsignacion = simularFlujo): Promise<ResultadoSimulacion> {
    const resultado = await simular({ ...(contexto ?? await this.contextoSimulacion(tenantId)), incluirTraza });
    const arbol = await this.prisma.ordenTrabajoItem.findMany({
      where: {
        tenantId,
        orden: { estado: { in: ESTADOS_TABLERO } },
        OR: [{ contieneLotesEntrega: true }, { loteEntregaId: { not: null } }],
      },
      select: {
        id: true,
        parentItemId: true,
        contieneLotesEntrega: true,
        loteEntregaId: true,
      },
    });
    agregarEtaEntregas(resultado.porItem, arbol);
    return resultado;
  }

  // Sólo para el detalle autorizado. No cambia el contexto firmado de los planes.
  async lotesPrevision(tenantId: string, ids: string[]) {
    const lotes = await this.prisma.loteProduccionEntrega.findMany({
      where: { tenantId, id: { in: ids } },
      select: loteTableroSelect,
    });
    return new Map(lotes.map((lote) => [lote.id, lote]));
  }

  /** Contexto compartido por ETA y F6. Recupera metadatos en memoria. Sólo
   * una operación escritora ya autorizada puede pedir guardar el backfill. */
  async contextoSimulacion(
    tenantId: string,
    db: Prisma.TransactionClient = this.prisma,
    recuperarHistoricos: boolean | 'lectura' = 'lectura',
    finalidad: 'eta_capacidad' | 'asignacion_automatica' | 'planificacion_avanzada' = 'eta_capacidad',
  ) {
    // El motor se comparte; asignar personal no requiere contratar la ETA.
    await this.capacidades.exigirIncluida(tenantId, finalidad, db);
    const [items, estaciones, duraciones, dias, config, regional, sinMargen] =
      await Promise.all([
        this.assembleItems(tenantId, db, recuperarHistoricos),
        this.produccion.findEstaciones(tenantId, db),
        this.produccion.findDuracionesFamilias(tenantId, db),
        this.produccion.findDiasNoLaborables(tenantId, db),
        this.produccion.getConfiguracion(tenantId, db),
        regionalDelTenant(db, tenantId),
        db.producto.findMany({
          where: {
            tenantId,
            atributosComercialesJson: { path: ['excluirMargenEntrega'], equals: true },
          },
          select: { id: true },
        }),
      ]);
    const medianas = new Map(
      duraciones.map((d) => [d.familiaCodigo, d.medianaMin]),
    );
    const noLaborables = new Set(dias.map((d) => d.fecha));
    return {
      items,
      estaciones: estaciones as Estacion[],
      medianas,
      ahora: new Date(),
      noLaborables,
      tiempoEntrePasosMin: config.tiempoEntrePasosMin,
      margenEtaDias: config.margenEtaDias,
      productosSinMargenEntrega: sinMargen.map((p) => p.id),
      // El calendario de las estaciones es hora de pared del TALLER, y este
      // proceso corre en UTC: sin la zona, las franjas se corren 3 horas.
      zona: regional.zonaHoraria,
    };
  }

  /** El subconjunto de `TableroItemData` que el motor necesita, desde Prisma. */
  private async assembleItems(
    tenantId: string,
    db: Prisma.TransactionClient,
    recuperarHistoricos: boolean | 'lectura',
  ): Promise<TableroItemData[]> {
    const ordenes = await db.ordenTrabajo.findMany({
      where: { tenantId, estado: { in: ESTADOS_TABLERO } },
      select: {
        id: true,
        numero: true,
        estado: true,
        fechaEntrega: true,
        items: {
          where: { contieneLotesEntrega: false },
          orderBy: { ordenIndice: 'asc' },
          select: {
            id: true,
            nombre: true,
            parentItemId: true,
            loteEntregaId: true,
            cotizacionItem: { select: { productoId: true } },
            fechaEntrega: true,
            pasos: {
              orderBy: { indice: 'asc' },
              select: {
                id: true,
                indice: true,
                nodoClave: true,
                nestingLoteId: true,
                nestingLoteRol: true,
                esTerminal: true,
                nombre: true,
                familiaCodigo: true,
                estacionManualId: true,
                centroCostoId: true,
                maquinaId: true,
                duracionEstimadaMin: true,
                demandaHumanaJson: true,
                estado: true,
                iniciadoEl: true,
                tramos: {
                  select: { inicioEl: true, finEl: true, usuarioId: true },
                },
                planificadoDesde: true,
                planificadoHasta: true,
                atencionPlanificadaJson: true,
                asignacionPersonalJson: true,
                asignacionManualJson: true,
                mesaUsuarioId: true,
                tipoEjecucion: true,
                plazoProveedorDias: true,
                dependenciasEntrantes: {
                  where: { obligatoria: true },
                  select: { predecesorPasoId: true },
                },
                dependenciasSalientes: {
                  where: { obligatoria: true },
                  select: { sucesorPasoId: true },
                },
              },
            },
          },
        },
      },
    });
    // false conserva el camino liviano del reparto; 'lectura' recupera las
    // fases históricas sin escribir; true exige una transacción ya autorizada.
    // Los participantes de una operación entre productos sólo esperan su
    // finalización. No ocupar otra máquina ni recurrir a la mediana histórica.
    for (const orden of ordenes) {
      const pasos = orden.items.flatMap(i => i.pasos);
      const operativos = new Map(pasos.filter(p => p.nestingLoteRol === 'OPERATIVO' &&
        p.nestingLoteId?.startsWith('ot-')).map(p => [p.nestingLoteId, p.id]));
      for (const paso of pasos) {
        const id = operativos.get(paso.nestingLoteId);
        if (!id || paso.nestingLoteRol !== 'PARTICIPANTE') continue;
        paso.tipoEjecucion = 'material';
        paso.dependenciasEntrantes = [{ predecesorPasoId: id }];
        paso.maquinaId = null;
        paso.demandaHumanaJson = null;
      }
    }
    const recuperadas =
      recuperarHistoricos === false
        ? new Map<string, DemandaHumana>()
        : await recuperarDemandasHistoricas(
            db,
            tenantId,
            ordenes.flatMap((o) => o.items.flatMap((i) => i.pasos)),
            recuperarHistoricos === true,
          );
    for (const orden of ordenes)
      for (const item of orden.items)
        for (const paso of item.pasos) {
          const demanda = recuperadas.get(paso.id);
          if (demanda)
            paso.demandaHumanaJson = demanda as unknown as Prisma.JsonValue;
        }
    const fechaEntregaIso = (f: Date | null) =>
      f ? f.toISOString().slice(0, 10) : null;
    // Tecnología por máquina (derivada, no persistida): habilita el ruteo a
    // estación "por tecnología" en el motor de flujo. Espejo del tablero.
    const tecnologias = await this.tecnologiaPorMaquina(
      tenantId,
      ordenes.flatMap((orden) =>
        orden.items.flatMap((item) => item.pasos.map((p) => p.maquinaId)),
      ),
      db,
    );
    const empleadosAsignables = await db.empleado.findMany({
      where: { tenantId },
      select: { id: true, userId: true },
    });
    return ordenes.flatMap((orden) =>
      orden.items.map((item) => ({
        id: item.id,
        nombre: item.nombre,
        productoId: item.cotizacionItem?.productoId ?? null,
        parentItemId: item.parentItemId,
        loteEntregaId: item.loteEntregaId,
        ordenId: orden.id,
        ordenNumero: orden.numero,
        ordenEstado: orden.estado,
        fechaEntrega: fechaEntregaIso(item.fechaEntrega ?? orden.fechaEntrega),
        sinRuta: item.pasos.length === 0,
        pasos: item.pasos.map(
          (paso): TableroPasoData => ({
            id: paso.id,
            indice: paso.indice,
            nodoClave: paso.nodoClave,
            esTerminal: paso.esTerminal,
            planificadoDesde: paso.planificadoDesde?.toISOString() ?? null,
            planificadoHasta: paso.planificadoHasta?.toISOString() ?? null,
            atencionPlanificada: paso.atencionPlanificadaJson,
            personalFijo: personalFijoDelPaso(
              {
                ...paso,
                operadorActualUsuarioId: paso.tramos.find((t) => !t.finEl)
                  ?.usuarioId,
              },
              empleadosAsignables,
            ),
            predecesorPasoIds: paso.dependenciasEntrantes.map(
              (dependencia) => dependencia.predecesorPasoId,
            ),
            sucesorPasoIds: paso.dependenciasSalientes.map(
              (dependencia) => dependencia.sucesorPasoId,
            ),
            nombre: paso.nombre,
            familiaCodigo: paso.familiaCodigo,
            estacionManualId: paso.estacionManualId,
            plantillaCodigo:
              resolverFamilia(paso.familiaCodigo)?.plantillaCodigo ?? null,
            centroCostoId: paso.centroCostoId,
            maquinaId: paso.maquinaId,
            requiereMaquina: !admitePasoSinMaquina(paso.familiaCodigo, paso.tipoEjecucion),
            demandaHumana:
              paso.maquinaId && paso.estado !== 'hecho'
                ? aplicarOperacionMaquina(
                    leerDemandaHumana(
                      paso.demandaHumanaJson,
                      Number(paso.duracionEstimadaMin ?? -1),
                    ),
                    tecnologias.get(paso.maquinaId)?.operacionMaquina ?? null,
                  )
                : paso.demandaHumanaJson,
            tramosEjecucion: paso.tramos.map((t) => ({
              inicio: t.inicioEl.toISOString(),
              fin: t.finEl?.toISOString() ?? null,
            })),
            tecnologia: paso.maquinaId
              ? (tecnologias.get(paso.maquinaId)?.tecnologia ?? null)
              : null,
            duracionEstimadaMin:
              paso.duracionEstimadaMin === null
                ? null
                : Number(paso.duracionEstimadaMin),
            estado: paso.estado as TableroPasoEstado,
            iniciadoEl: paso.iniciadoEl ? paso.iniciadoEl.toISOString() : null,
            tipoEjecucion: paso.tipoEjecucion,
            plazoProveedorDias: paso.plazoProveedorDias,
          }),
        ),
      })),
    );
  }

  /**
   * Mapa `maquinaId → tecnología` para un lote de pasos. La tecnología se
   * deriva de `Maquina` en lectura (no se persiste). Una query por corrida.
   */
  private async tecnologiaPorMaquina(
    tenantId: string,
    maquinaIds: Array<string | null>,
    db: Prisma.TransactionClient,
  ): Promise<
    Map<
      string,
      {
        tecnologia: string | null;
        operacionMaquina: ModoOperacionMaquina | null;
      }
    >
  > {
    const ids = Array.from(
      new Set(maquinaIds.filter((id): id is string => id !== null)),
    );
    if (ids.length === 0) return new Map();
    const maquinas = await db.maquina.findMany({
      where: { tenantId, id: { in: ids } },
      select: {
        id: true,
        plantilla: true,
        parametrosTecnicosJson: true,
        capacidadesAvanzadasJson: true,
      },
    });
    return new Map(
      maquinas.map(
        (m) =>
          [
            m.id,
            {
              tecnologia: resolverTecnologiaMaquina(m),
              operacionMaquina: leerModoOperacionMaquina(
                (m.parametrosTecnicosJson as Record<string, unknown> | null)
                  ?.operacionMaquina,
              ),
            },
          ] as const,
      ),
    );
  }

  // ── Hito de emisión ────────────────────────────────────────────────────

  /**
   * Congela el ETA de los items de una orden recién emitida. Best-effort: la
   * emisión NUNCA se bloquea ni falla por esto (se llama post-commit). Un
   * fallo del motor deja una fila con `sinEstimar` para no perder cobertura.
   */
  async capturarEmision(auth: Pick<CurrentAuth, 'tenantId'>, ordenId: string, lote?: ResultadoSimulacion['porItem']): Promise<void> {
    if (!(await this.capacidades.puedeOperar(auth.tenantId, 'eta_capacidad')))
      return;
    const items = await this.prisma.ordenTrabajoItem.findMany({
      where: {
        tenantId: auth.tenantId,
        ordenId,
        orden: { estado: { in: ESTADOS_TABLERO } },
      },
      select: {
        id: true,
        fechaEntrega: true,
        orden: { select: { fechaEntrega: true } },
      },
    });
    if (items.length === 0) return;

    let porItem: ResultadoSimulacion['porItem'] | null = null;
    try {
      porItem = lote ?? (await this.correr(auth.tenantId, false)).porItem;
    } catch (error) {
      if (this.esRetiradaEta(error)) return;
      this.logger.error(
        `No se pudo correr el motor para la promesa de emisión (orden ${ordenId}).`,
        textoErrorLog(error),
      );
    }

    await this.persistirConEta(auth.tenantId, async (tx) => {
      const ordenes = await tx.$queryRaw<Array<{ id: string }>>`
        SELECT id FROM "OrdenTrabajo"
        WHERE "tenantId" = ${auth.tenantId}::uuid AND id = ${ordenId}::uuid
          AND estado IN ('pendiente', 'produccion') FOR UPDATE`;
      if (!ordenes.length) return;
      // Serializa reintentos de emisión y no reemplaza la promesa original.
      const [vigentes, existentes] = await Promise.all([
        tx.ordenTrabajoItem.findMany({
          where: {
            tenantId: auth.tenantId,
            ordenId,
            id: { in: items.map((i) => i.id) },
          },
          select: { id: true },
        }),
        tx.etaPromesa.findMany({
          where: { tenantId: auth.tenantId, ordenId, hito: 'emision' },
          select: { itemId: true },
        }),
      ]);
      const ids = new Set(vigentes.map((i) => i.id));
      const capturados = new Set(existentes.map((p) => p.itemId));
      const nuevos = items.filter(
        (i) => ids.has(i.id) && !capturados.has(i.id),
      );
      if (!nuevos.length) return;
      await tx.etaPromesa.createMany({
        data: nuevos.map((item) => {
          const eta = porItem?.get(item.id) ?? null;
          return {
            tenantId: auth.tenantId,
            ordenId,
            itemId: item.id,
            hito: 'emision',
            finEstimado: eta?.finEstimado ?? null,
            sinEstimar: eta ? eta.sinEstimar : true,
            parcial: eta?.parcial ?? false,
            fechaEntrega: item.fechaEntrega ?? item.orden.fechaEntrega,
          };
        }),
      });
    });
  }

  // ── Cierre del item ──────────────────────────────────────────────────────

  /**
   * Al finalizar una orden: descompone el ciclo real de cada item y completa
   * las promesas abiertas con `finReal`/`errorMin`. Post-commit, best-effort.
   * Idempotente: sólo toca promesas con `finReal` nulo y recomputa el ciclo.
   */
  async capturarCierre(tenantId: string, ordenId: string): Promise<void> {
    // Es el cierre de una operación ya confirmada, incluso si luego se retiró
    // ETA o la cuenta pasó a sólo lectura. No corre el motor ni crea proyecciones.
    await this.prisma.$transaction(
      async (tx) => {
        await bloquearCupoUsuarios(tx, tenantId);
        const ordenes = await tx.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM "OrdenTrabajo"
      WHERE "tenantId" = ${tenantId}::uuid AND id = ${ordenId}::uuid
        AND estado IN ('finalizada', 'entregada') FOR UPDATE`;
        if (!ordenes.length) return;
        const items = await tx.ordenTrabajoItem.findMany({
          where: { tenantId, ordenId },
          select: {
            id: true,
            parentItemId: true,
            contieneLotesEntrega: true,
            loteEntregaId: true,
            pasos: {
              select: {
                iniciadoEl: true,
                completadoEl: true,
                tiempoRealMin: true,
                tipoEjecucion: true,
              },
            },
          },
        });

        for (const item of items) {
          const pasos =
            item.contieneLotesEntrega || item.loteEntregaId
              ? descendientesEntrega(items, item).flatMap((i) => i.pasos)
              : item.pasos;
          const ciclo = descomponerCiclo(
            pasos.map((p) => ({
              iniciadoEl: p.iniciadoEl,
              completadoEl: p.completadoEl,
              tiempoRealMin:
                p.tiempoRealMin === null ? null : Number(p.tiempoRealMin),
              tipoEjecucion: p.tipoEjecucion,
            })),
          );
          const { finReal, ...campos } = ciclo;
          await tx.ordenTrabajoItem.update({
            where: { id: item.id, tenantId },
            data: campos,
          });
          if (!finReal) continue;

          const abiertas = await tx.etaPromesa.findMany({
            where: { tenantId, ordenId, itemId: item.id, finReal: null },
            select: { id: true, finEstimado: true },
          });
          for (const promesa of abiertas) {
            const errorMin = promesa.finEstimado
              ? Math.round(
                  (finReal.getTime() - promesa.finEstimado.getTime()) / 60000,
                )
              : null;
            await tx.etaPromesa.update({
              where: { id: promesa.id, tenantId },
              data: { finReal, errorMin },
            });
          }
        }
      },
      { timeout: 15_000 },
    );
  }

  /**
   * Borra las promesas todavía abiertas de una orden que se canceló.
   *
   * Una promesa sin `finReal` es "esto todavía se está haciendo". Si la orden
   * se cancela, esa fila no se va a cerrar nunca y quedaría contando como
   * atraso infinito en la precisión del pronóstico. Las ya cerradas se
   * conservan: ahí sí hubo entrega real que medir.
   */
  async descartarPromesasAbiertas(
    tenantId: string,
    ordenId: string,
  ): Promise<number> {
    const { count } = await this.prisma.etaPromesa.deleteMany({
      where: { tenantId, finReal: null, item: { ordenId } },
    });
    return count;
  }

  // ── Foto diaria (F2): cron por tenant ──────────────────────────────────

  /** Tenants con algo que snapshotear (órdenes vivas en el tablero). */
  async tenantsConActividad(): Promise<string[]> {
    const filas = await this.prisma.ordenTrabajo.groupBy({
      by: ['tenantId'],
      where: { estado: { in: ESTADOS_TABLERO } },
    });
    return filas.map((f) => f.tenantId);
  }

  /**
   * Corre el motor una vez y escribe las fotos del día por estación y por
   * item. Idempotente: upsert por (tenant, fecha, clave) — re-correr el mismo
   * día pisa, no duplica.
   */
  async snapshotDiario(tenantId: string, ahora = new Date()): Promise<boolean> {
    if (!(await this.capacidades.puedeOperar(tenantId, 'eta_capacidad')))
      return false;
    const [{ porItem, traza }, estaciones, dias, entregas, regional] =
      await Promise.all([
        this.correr(tenantId),
        this.produccion.findEstaciones(tenantId),
        this.produccion.findDiasNoLaborables(tenantId),
        this.prisma.ordenTrabajoItem.findMany({
          where: {
            tenantId,
            orden: { estado: { in: ESTADOS_TABLERO } },
          },
          select: {
            id: true,
            fechaEntrega: true,
            orden: { select: { fechaEntrega: true } },
          },
        }),
        regionalDelTenant(this.prisma, tenantId),
      ]);
    const noLaborables = new Set(dias.map((d) => d.fecha));
    // "El día" del snapshot es el día LOCAL del taller (misma convención que
    // DiaNoLaborable — cierra la D8 de eta-metricas-historicas): antes se
    // usaba el día local del proceso, que en UTC coincidía de casualidad por
    // el horario del cron.
    const fecha = new Date(
      `${claveFechaEnZona(ahora, regional.zonaHoraria)}T00:00:00.000Z`,
    );

    const estacionesInfo: EstacionInfo[] = estaciones.map((e) => ({
      id: e.id,
      nombre: e.nombre,
      calendario: e.calendario,
      capacidadConcurrente: e.capacidadConcurrente,
      planificacionPorEmpleados: e.planificacionPorEmpleados,
      empleados: e.empleados,
    }));
    const fotosEstacion = construirSnapshotsEstacion(
      traza.map((p) => ({
        estacionKey: p.estacionKey,
        duracionMin: p.duracionMin,
        esperaMin: p.esperaMin,
        candidatos: p.candidatos,
        inicio: p.inicio,
        fin: p.fin,
        reservasHumanas: p.reservasHumanas,
        tercerizado: p.tercerizado,
      })),
      estacionesInfo,
      ahora,
      noLaborables,
      regional.zonaHoraria,
    );
    const entregaPorItem = new Map(
      entregas.map((e) => [
        e.id,
        (e.fechaEntrega ?? e.orden.fechaEntrega)
          ? (e.fechaEntrega ?? e.orden.fechaEntrega)!.toISOString().slice(0, 10)
          : null,
      ]),
    );
    const fotosItem = construirSnapshotsItem(
      porItem,
      entregaPorItem,
      regional.zonaHoraria,
    );

    return this.persistirConEta(tenantId, async (tx) => {
      for (const foto of fotosEstacion) {
        const { estacionKey, ...campos } = foto;
        await tx.etaSnapshotEstacion.upsert({
          where: {
            tenantId_fecha_estacionKey: { tenantId, fecha, estacionKey },
          },
          create: { tenantId, fecha, estacionKey, ...campos },
          update: campos,
        });
      }
      for (const foto of fotosItem) {
        const { itemId, ...campos } = foto;
        await tx.etaSnapshotItem.upsert({
          where: { tenantId_fecha_itemId: { tenantId, fecha, itemId } },
          create: { tenantId, fecha, itemId, ...campos },
          update: campos,
        });
      }
    });
  }

  /** El cálculo no mantiene un lock largo; la publicación sí revalida el
   * contrato con el mismo cerrojo que usa el cambio de plan. Todo o nada. */
  private async persistirConEta(
    tenantId: string,
    guardar: (tx: Prisma.TransactionClient) => Promise<void>,
  ) {
    try {
      await this.prisma.$transaction(
        async (tx) => {
          await this.capacidades.exigirOperacionTx(
            tx,
            tenantId,
            ['eta_capacidad'],
            ['eta_capacidad'],
          );
          await guardar(tx);
        },
        { timeout: 30_000 },
      );
      return true;
    } catch (error) {
      if (this.esRetiradaEta(error)) return false;
      throw error;
    }
  }

  private esRetiradaEta(error: unknown) {
    if (
      !(
        error instanceof ForbiddenException ||
        error instanceof ConflictException
      )
    )
      return false;
    const respuesta = error.getResponse();
    return (
      typeof respuesta === 'object' &&
      respuesta &&
      'code' in respuesta &&
      [
        'CAPACIDAD_NO_DISPONIBLE',
        'CAPACIDAD_NO_INCLUIDA',
        'CAMBIO_PLAN_PENDIENTE',
      ].includes(String(respuesta.code))
    );
  }

  /** Serie diaria de la cola por estación (opcional: una estación / rango). */
  async seriesColas(
    tenantId: string,
    filtro?: { estacionKey?: string; desde?: string; hasta?: string },
  ) {
    await this.capacidades.exigirAlgunaIncluida(tenantId, [
      'eta_capacidad',
      'reportes_produccion',
    ]);
    const fecha: Prisma.DateTimeFilter = {};
    if (filtro?.desde) fecha.gte = new Date(`${filtro.desde}T00:00:00.000Z`);
    if (filtro?.hasta) fecha.lte = new Date(`${filtro.hasta}T00:00:00.000Z`);
    return this.prisma.etaSnapshotEstacion.findMany({
      where: {
        tenantId,
        ...(filtro?.estacionKey ? { estacionKey: filtro.estacionKey } : {}),
        ...(filtro?.desde || filtro?.hasta ? { fecha } : {}),
      },
      orderBy: [{ fecha: 'asc' }, { estacionNombre: 'asc' }],
    });
  }

  // ── Reporte: precisión de las promesas ───────────────────────────────────

  /**
   * Precisión del pronóstico sobre las promesas ya cerradas (finReal). MAE,
   * mediana y p90 del error absoluto; sesgo con signo (+ = tiende a terminar
   * tarde); % dentro de ±4 h y ±1 día; cobertura (qué fracción de lo cerrado
   * tenía un ETA estimable). Rango opcional por `congeladaEl`.
   */
  async precision(
    auth: CurrentAuth,
    rango?: { desde?: string; hasta?: string },
  ) {
    await this.capacidades.exigirAlgunaIncluida(auth.tenantId, [
      'eta_capacidad',
      'reportes_produccion',
    ]);
    const congeladaEl: Prisma.DateTimeFilter = {};
    if (rango?.desde)
      congeladaEl.gte = new Date(`${rango.desde}T00:00:00.000Z`);
    if (rango?.hasta)
      congeladaEl.lte = new Date(`${rango.hasta}T23:59:59.999Z`);
    const promesas = await this.prisma.etaPromesa.findMany({
      where: {
        tenantId: auth.tenantId,
        finReal: { not: null },
        ...(rango?.desde || rango?.hasta ? { congeladaEl } : {}),
      },
      select: { errorMin: true, sinEstimar: true },
    });
    return resumirPrecision(promesas);
  }

  /** Variante usada por Reportes: recibe los bordes ya resueltos en la zona del tenant. */
  async precisionEnRango(tenantId: string, rango: Rango) {
    await this.capacidades.exigirAlgunaIncluida(tenantId, [
      'eta_capacidad',
      'reportes_produccion',
    ]);
    const promesas = await this.prisma.etaPromesa.findMany({
      where: {
        tenantId,
        finReal: { not: null },
        congeladaEl: { gte: rango.desde, lt: finExclusivo(rango) },
      },
      select: { errorMin: true, sinEstimar: true },
    });
    return resumirPrecision(promesas);
  }

  // ── Reporte: salud del modelo (F3) ───────────────────────────────────────

  /**
   * Salud del pronóstico: cobertura (qué fracción de las promesas tuvo ETA y
   * cuánta corrió con supuestos) + sesgo de duración por familia con el
   * sugeridor de correcciones. El sugeridor sólo PROPONE (D9): aplicar la
   * corrección sigue siendo decisión humana.
   */
  async saludModelo(tenantId: string, rango?: Rango) {
    await this.capacidades.exigirAlgunaIncluida(tenantId, [
      'eta_capacidad',
      'reportes_produccion',
    ]);
    const borde = rango
      ? { gte: rango.desde, lt: finExclusivo(rango) }
      : undefined;
    const promesas = await this.prisma.etaPromesa.findMany({
      where: { tenantId, ...(borde ? { congeladaEl: borde } : {}) },
      select: { sinEstimar: true, parcial: true },
    });
    const total = promesas.length;
    const sinEstimar = promesas.filter((p) => p.sinEstimar).length;
    const parcial = promesas.filter((p) => p.parcial).length;
    const un = (n: number) => Math.round(n * 10) / 10;
    const cobertura = {
      promesas: total,
      conEtaPct: total > 0 ? un(((total - sinEstimar) / total) * 100) : 0,
      sinEstimarPct: total > 0 ? un((sinEstimar / total) * 100) : 0,
      parcialPct: total > 0 ? un((parcial / total) * 100) : 0,
    };

    // Estimado vs real por familia, sólo tiempos MEDIDOS (mismo filtro que la
    // mediana de duraciones): el sugeridor se apoya en medición, no percepción.
    const filas = await this.prisma.$queryRaw<FilaSesgo[]>`
      SELECT "familiaCodigo",
             COUNT(*)::int AS "muestras",
             percentile_cont(0.5) WITHIN GROUP (
               ORDER BY "duracionEstimadaMin"
             ) AS "medianaEstimadoMin",
             percentile_cont(0.5) WITHIN GROUP (
               ORDER BY "tiempoRealMin"
             ) AS "medianaRealMin"
      FROM "OrdenTrabajoItemPaso"
      WHERE "tenantId" = ${tenantId}::uuid
        AND "estado" = 'hecho'
        AND "tiempoRealMin" IS NOT NULL
        AND "duracionEstimadaMin" IS NOT NULL
        AND "tiempoFuente" IN ('medido', 'medido_lote')
        AND "nestingLoteRol" IS DISTINCT FROM 'PARTICIPANTE'
        ${
          rango
            ? Prisma.sql`AND "completadoEl" >= ${rango.desde} AND "completadoEl" < ${finExclusivo(rango)}`
            : Prisma.empty
        }
      GROUP BY "familiaCodigo"
      HAVING COUNT(*) >= 3
    `;
    const sesgoFamilias = evaluarSesgoFamilias(
      filas.map((f) => ({
        familiaCodigo: f.familiaCodigo,
        muestras: Number(f.muestras),
        medianaEstimadoMin: Number(f.medianaEstimadoMin),
        medianaRealMin: Number(f.medianaRealMin),
      })),
    ).map((fila) => ({
      ...fila,
      familiaNombre: resolverFamilia(fila.familiaCodigo)?.nombre ?? null,
    }));

    return { cobertura, sesgoFamilias };
  }
}
