import { PRODUCTO_CON_IVA_SQL } from './importes-referencia-sql';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { COSTO_ITEM_OT_SQL, PASOS_ECONOMICOS_SQL, COSTO_VARIABLE_PASO_SQL } from './costos-snapshot-sql';
import { equilibrioMensual } from './equilibrio-mensual';
import { PrismaService } from '../prisma/prisma.service';
import { finExclusivo, fraccionMesEnRango, mesesDelRango, type Rango } from './periodo';

/**
 * Rentabilidad — el corazón del Panel. Margen bruto, margen de
 * CONTRIBUCIÓN y PUNTO DE EQUILIBRIO, más el gasto estructural por centro.
 * Todo agregado en SQL sobre el snapshot de cada item (precio/costo) y los
 * componentes de costo por período. Ver docs/reportes-plan-backend.md §4.
 */

const r2 = (n: number) => Math.round(n * 100) / 100;

export type CategoriaGasto = { categoria: string; monto: number; pct: number };

export type RentabilidadPeriodo = {
  ventas: number;
  ventasConIva: number;
  costoTotal: number;
  margenBruto: number;
  margenBrutoPct: number;
  costosVariables: number;
  contribucion: number;
  contribucionPct: number;
  costosFijos: number;
  /** null cuando no se puede calcular (sin fijos o contribución no positiva). */
  puntoEquilibrio: number | null;
  avancePct: number | null;
  gastoPorCategoria: CategoriaGasto[];
  itemsSinCosto: number;
  itemsCostoEstimado?: number;
  itemsCostoParcial?: number;
};

@Injectable()
export class RentabilidadService {
  constructor(private readonly prisma: PrismaService) {}

  async periodo(tenantId: string, rango: Rango): Promise<RentabilidadPeriodo> {
    const desde = rango.desde;
    const hastaExcl = finExclusivo(rango);

    const [ventasCosto, variables, gastosFijos] = await Promise.all([
      // Ventas (neto del OT item) + costo (snapshot de cotización).
      this.prisma.$queryRaw<
        Array<{ ventas: number; ventasConIva: number; costo: number; items_sin_costo: number; estimados: number; parciales: number }>
      >`
        SELECT COALESCE(SUM(oti.subtotal), 0)::float8 AS ventas,
               COALESCE(SUM(${Prisma.raw(PRODUCTO_CON_IVA_SQL)}), 0)::float8 AS "ventasConIva",
               COALESCE(SUM(${Prisma.raw(COSTO_ITEM_OT_SQL)}), 0)::float8 AS costo,
               COUNT(*) FILTER (WHERE ci.id IS NULL)::int AS items_sin_costo,
               COUNT(*) FILTER (WHERE ci."origen" = 'TRABAJO_MEDIDA')::int AS estimados,
               COUNT(*) FILTER (WHERE ci."trazabilidadJson"->'trabajoMedida'->>'estimacionParcial' = 'true')::int AS parciales
        FROM "OrdenTrabajoItem" oti
        JOIN "OrdenTrabajo" ot ON ot.id = oti."ordenId"
        LEFT JOIN "CotizacionItem" ci ON ci.id = oti."cotizacionItemId"
        WHERE oti."parentItemId" IS NULL AND oti."tenantId" = ${tenantId}::uuid
          AND ot.estado NOT IN ('borrador', 'cancelada')
          AND ot."fechaEmision" >= ${desde}
          AND ot."fechaEmision" < ${hastaExcl}
      `,
      // Costos VARIABLES: líneas MATERIAL + CONSUMIBLE_MAQUINA +
      // DESGASTE_MAQUINA de la trazabilidad (papel + tintas + costo por
      // click) — lo que escala con cada trabajo.
      this.prisma.$queryRaw<Array<{ variables: number }>>`
        SELECT COALESCE(SUM(${Prisma.raw(COSTO_VARIABLE_PASO_SQL)}), 0)::float8 AS variables
        FROM "OrdenTrabajoItem" oti
        JOIN "OrdenTrabajo" ot ON ot.id = oti."ordenId"
        JOIN "CotizacionItem" ci ON ci.id = oti."cotizacionItemId"
        CROSS JOIN LATERAL (${Prisma.raw(PASOS_ECONOMICOS_SQL)}) pasos_economicos
        WHERE oti."parentItemId" IS NULL AND oti."tenantId" = ${tenantId}::uuid
          AND ot.estado NOT IN ('borrador', 'cancelada')
          AND ot."fechaEmision" >= ${desde}
          AND ot."fechaEmision" < ${hastaExcl}
      `,
      // Costos FIJOS de estructura (gastos fijos recurrentes con vigencia).
      // Fuente única del pool del punto de equilibrio; se prorratean por rango
      // en JS según los meses en que cada gasto está vigente.
      this.prisma.gastoFijoEstructura.findMany({
        where: { tenantId, activo: true },
        select: {
          categoria: { select: { nombre: true } },
          importeMensual: true,
          vigenteDesde: true,
          vigenteHasta: true,
        },
      }),
    ]);

    const ventas = ventasCosto[0]?.ventas ?? 0;
    const costoTotal = ventasCosto[0]?.costo ?? 0;
    const itemsSinCosto = ventasCosto[0]?.items_sin_costo ?? 0;
    const costosVariables = variables[0]?.variables ?? 0;

    // Costos fijos prorrateados por rango y agrupados por categoría (donut).
    // Cada gasto suma en los meses del rango en que está vigente.
    const meses = mesesDelRango(rango);
    const porCategoria = new Map<string, number>();
    let costosFijos = 0;
    for (const gasto of gastosFijos) {
      const importe = Number(gasto.importeMensual);
      for (const mes of meses) {
        const vigente =
          gasto.vigenteDesde <= mes &&
          (gasto.vigenteHasta === null || mes <= gasto.vigenteHasta);
        if (!vigente) continue;
        const proporcion = importe * fraccionMesEnRango(mes, rango);
        costosFijos += proporcion;
        const cat = gasto.categoria.nombre;
        porCategoria.set(cat, (porCategoria.get(cat) ?? 0) + proporcion);
      }
    }

    const margenBruto = ventas - costoTotal;
    const contribucion = ventas - costosVariables;
    const contribFrac = ventas > 0 ? contribucion / ventas : 0;
    const puntoEquilibrio =
      costosFijos > 0 && contribFrac > 0 ? costosFijos / contribFrac : null;
    const avancePct =
      puntoEquilibrio && puntoEquilibrio > 0 ? (ventas / puntoEquilibrio) * 100 : null;

    const gastoPorCategoria: CategoriaGasto[] = [...porCategoria.entries()]
      .map(([categoria, monto]) => ({
        categoria,
        monto: r2(monto),
        pct: costosFijos > 0 ? r2((monto / costosFijos) * 100) : 0,
      }))
      .sort((a, b) => b.monto - a.monto);

    return {
      ventas: r2(ventas),
      ventasConIva: r2(ventasCosto[0]?.ventasConIva ?? 0),
      costoTotal: r2(costoTotal),
      margenBruto: r2(margenBruto),
      margenBrutoPct: ventas > 0 ? r2((margenBruto / ventas) * 100) : 0,
      costosVariables: r2(costosVariables),
      contribucion: r2(contribucion),
      contribucionPct: r2(contribFrac * 100),
      costosFijos: r2(costosFijos),
      puntoEquilibrio: puntoEquilibrio !== null ? r2(puntoEquilibrio) : null,
      avancePct: avancePct !== null ? r2(avancePct) : null,
      gastoPorCategoria,
      itemsSinCosto,
      itemsCostoEstimado: ventasCosto[0]?.estimados ?? 0,
      itemsCostoParcial: ventasCosto[0]?.parciales ?? 0,
    };
  }

  /**
   * Bloque para el Panel: el período actual, sus deltas contra el anterior
   * (ventas en %, márgenes en puntos), y si hay comparativa. Lo consumen
   * las tabs Resumen y Finanzas.
   */
  async bloque(tenantId: string, rango: Rango, anterior: Rango) {
    const [actual, prev, meses] = await Promise.all([
      this.periodo(tenantId, rango),
      this.periodo(tenantId, anterior),
      this.prisma.$transaction(async (tx) => {
        // El costo estimado del árbol recursivo dispara JIT incluso con una OT.
        // SET LOCAL sólo afecta esta consulta y se revierte al liberar la conexión.
        await tx.$executeRaw`SET LOCAL jit = off`;
        return equilibrioMensual(tx, tenantId, rango);
      }),
    ]);
    const sinComparativa = prev.ventas === 0;
    return {
      actual,
      sinComparativa,
      equilibrioMensual: meses,
      deltas: {
        // Ventas: variación porcentual. Márgenes: variación en PUNTOS.
        ventasPct: prev.ventas > 0 ? r2(((actual.ventas - prev.ventas) / prev.ventas) * 100) : null,
        margenBrutoPts: sinComparativa ? null : r2(actual.margenBrutoPct - prev.margenBrutoPct),
        contribucionPts: sinComparativa ? null : r2(actual.contribucionPct - prev.contribucionPct),
      },
    };
  }

  /** Límites honestos para la meta del reporte, según lo que pasó. */
  limites(p: RentabilidadPeriodo): string[] {
    const l: string[] = [];
    if (p.itemsCostoEstimado) l.push(`${p.itemsCostoEstimado} trabajo(s) a medida con costos estimados.`);
    if (p.itemsCostoParcial) l.push(`${p.itemsCostoParcial} trabajo(s) a medida tienen horas sin estimar: el margen incluye costos parciales.`);
    if (p.itemsSinCosto > 0) {
      l.push(
        `${p.itemsSinCosto} item(s) sin snapshot de costo, excluidos del costo.`,
      );
    }
    if (p.costosFijos === 0) {
      l.push('Sin gastos fijos de estructura vigentes: sin punto de equilibrio.');
    } else if (p.puntoEquilibrio === null) {
      l.push('Contribución no positiva: punto de equilibrio indefinido.');
    }
    return l;
  }
}
