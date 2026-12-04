import { Prisma } from '@prisma/client';
import { claveFechaEnZona, instanteDe } from '../common/zona';
import {
  COSTO_VARIABLE_PASO_SQL,
  PASOS_ECONOMICOS_SQL,
} from './costos-snapshot-sql';
import { finExclusivo, type Rango } from './periodo';

type MesEquilibrio = {
  mes: string;
  corte: string;
  fijos: number;
  contribucion: number;
  saldo: number;
  primerDia: string | null;
  items: number;
  itemsEstimados: number;
};

export async function equilibrioMensual(
  db: Pick<Prisma.TransactionClient, '$queryRaw'>,
  tenantId: string,
  rango: Rango,
  hoy = new Date(),
) {
  if (rango.desde > hoy) return [];
  const inicio = claveFechaEnZona(rango.desde, rango.zona).slice(0, 7) + '-01';
  const corte = claveFechaEnZona(
    rango.hasta < hoy ? rango.hasta : hoy,
    rango.zona,
  );
  const fin = finExclusivo(rango);
  // Agregar primero los pasos de cada renglón conserva su venta una sola vez.
  // El cruce usa numeric hasta la salida, incluso si luego hay pérdidas.
  return db.$queryRaw<MesEquilibrio[]>`
    WITH meses AS (
      SELECT to_char(m, 'YYYY-MM') AS mes,
             LEAST((m + interval '1 month - 1 day')::date, ${corte}::date) AS corte
      FROM generate_series(${inicio}::date::timestamp, ${corte}::date::timestamp, interval '1 month') m
    ), estructura AS (
      SELECT m.mes, m.corte, COALESCE(SUM(g."importeMensual"), 0) AS fijos
      FROM meses m LEFT JOIN "GastoFijoEstructura" g ON g."tenantId" = ${tenantId}::uuid AND g.activo
        AND g."vigenteDesde" <= m.mes AND (g."vigenteHasta" IS NULL OR g."vigenteHasta" >= m.mes)
      GROUP BY m.mes, m.corte
    ), dias AS (
      SELECT ((ot."fechaEmision" AT TIME ZONE 'UTC') AT TIME ZONE ${rango.zona})::date AS dia,
             SUM(oti.subtotal - COALESCE(v.costo, 0)) AS contribucion, COUNT(*) AS items,
             COUNT(*) FILTER (WHERE ci.id IS NULL OR ci."origen" = 'TRABAJO_MEDIDA'
               OR ci."trazabilidadJson" IS NULL OR ci."trazabilidadJson" IN ('{}'::jsonb, 'null'::jsonb)) AS estimados
      FROM "OrdenTrabajo" ot
      JOIN "OrdenTrabajoItem" oti ON oti."ordenId" = ot.id AND oti."tenantId" = ot."tenantId"
      LEFT JOIN "CotizacionItem" ci ON ci.id = oti."cotizacionItemId" AND ci."tenantId" = ot."tenantId"
      LEFT JOIN LATERAL (
        SELECT SUM(${Prisma.raw(COSTO_VARIABLE_PASO_SQL)}) AS costo
        FROM (${Prisma.raw(PASOS_ECONOMICOS_SQL)}) pasos
      ) v ON true
      WHERE ot."tenantId" = ${tenantId}::uuid AND oti."parentItemId" IS NULL
        AND ot.estado NOT IN ('borrador', 'cancelada')
        AND ot."fechaEmision" >= ${instanteDe(inicio, '00:00', rango.zona)}
        AND ot."fechaEmision" < ${fin} AND ot."fechaEmision" <= ${hoy}
      GROUP BY 1
    ), avance AS (
      SELECT *, to_char(dia, 'YYYY-MM') AS mes,
             SUM(contribucion) OVER (PARTITION BY date_trunc('month', dia) ORDER BY dia) AS acumulada
      FROM dias
    )
    SELECT e.mes, to_char(e.corte,'YYYY-MM-DD') AS corte, e.fijos::float8,
           COALESCE(SUM(a.contribucion),0)::float8 AS contribucion,
           (COALESCE(SUM(a.contribucion),0) - e.fijos)::float8 AS saldo,
           to_char(MIN(a.dia) FILTER (WHERE e.fijos > 0 AND a.acumulada >= e.fijos),'YYYY-MM-DD') AS "primerDia",
           COALESCE(SUM(a.items),0)::int AS items, COALESCE(SUM(a.estimados),0)::int AS "itemsEstimados"
    FROM estructura e LEFT JOIN avance a USING (mes)
    GROUP BY e.mes, e.corte, e.fijos ORDER BY e.mes
  `;
}
