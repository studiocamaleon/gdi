import { BadRequestException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { claveFechaEnZona } from '../common/zona';
import { PrismaService } from '../prisma/prisma.service';
import { PRODUCTO_CON_IVA_SQL } from './importes-referencia-sql';
import {
  diasEntreClaves,
  finExclusivo,
  type Granularidad,
  type Rango,
} from './periodo';

const historico = Prisma.sql`'h-' || md5(jsonb_build_array(oti.codigo, oti.nombre)::text)`;
const producto = Prisma.sql`COALESCE(ci."productoId"::text, ${historico})`;

function lineas(tenantId: string, rango: Rango) {
  return Prisma.sql`
    FROM "OrdenTrabajo" ot
    JOIN "OrdenTrabajoItem" oti ON oti."ordenId" = ot.id AND oti."tenantId" = ot."tenantId"
    LEFT JOIN "CotizacionItem" ci ON ci.id = oti."cotizacionItemId" AND ci."tenantId" = ot."tenantId"
    WHERE ot."tenantId" = ${tenantId}::uuid AND oti."parentItemId" IS NULL
      AND ot.estado NOT IN ('borrador', 'cancelada')
      AND ot."fechaEmision" >= ${rango.desde} AND ot."fechaEmision" < ${finExclusivo(rango)}
  `;
}

type Opcion = { clave: string; nombre: string; codigo: string };
export function opcionesRendimiento(
  db: PrismaService,
  tenantId: string,
  rango: Rango,
) {
  return db.$queryRaw<Opcion[]>`
    WITH vendidos AS (
      SELECT ${producto} AS clave, MIN(oti.nombre) AS nombre, MIN(oti.codigo) AS codigo, SUM(oti.subtotal) AS ventas
      ${lineas(tenantId, rango)} GROUP BY 1
    ), catalogo AS (
      SELECT id::text AS clave, nombre, codigo FROM "Producto" WHERE "tenantId" = ${tenantId}::uuid
    )
    SELECT clave, COALESCE(c.nombre,v.nombre) AS nombre, COALESCE(c.codigo,v.codigo) AS codigo
    FROM catalogo c FULL JOIN vendidos v USING (clave)
    ORDER BY v.ventas DESC NULLS LAST, nombre, codigo, clave
  `;
}

type Punto = {
  fecha: string;
  ventas: number;
  ordenes: number;
  cantidades: Record<string, number>;
  eventosPrecio: { fecha: string; tipo: 'aumento' | 'baja' | 'regla' }[];
};

export async function participacionProductos(
  db: PrismaService, tenantId: string, rango: Rango, pagina: number, buscar: string,
) {
  const tamano = 10;
  // Sólo se pagina después de calcular el total del período. Ni buscar por
  // código ni avanzar de página cambia la participación de un producto.
  const filas = await db.$queryRaw<(Opcion & { monto: number; montoConIva: number; pct: number | null })[]>`
    WITH vendidos AS (
      SELECT ${producto} AS clave, MIN(ci."productoId"::text)::uuid AS catalogo_id,
             MIN(oti.nombre) AS nombre, MIN(oti.codigo) AS codigo,
             SUM(oti.subtotal) AS monto, SUM(${Prisma.raw(PRODUCTO_CON_IVA_SQL)}) AS bruto
      ${lineas(tenantId, rango)} GROUP BY 1
    ), ranking AS (
      SELECT v.clave, COALESCE(p.nombre, v.nombre) AS nombre, COALESCE(p.codigo, v.codigo) AS codigo,
             v.monto, v.bruto, SUM(v.monto) OVER () AS total
      FROM vendidos v
      LEFT JOIN "Producto" p ON p.id = v.catalogo_id AND p."tenantId" = ${tenantId}::uuid
    )
    SELECT clave, nombre, codigo, monto::float8 AS monto, bruto::float8 AS "montoConIva",
           ROUND(100 * monto / NULLIF(total, 0), 2)::float8 AS pct
    FROM ranking
    WHERE strpos(lower(nombre || ' ' || codigo), lower(${buscar.trim()})) > 0
    ORDER BY ranking.monto DESC, nombre, codigo, clave
    LIMIT ${tamano + 1} OFFSET ${(pagina - 1) * tamano}
  `;
  return { filas: filas.slice(0, tamano), hayMas: filas.length > tamano };
}
const unidades = { dia: 'day', semana: 'week', mes: 'month' } as const;

export async function rendimientoProducto(
  db: PrismaService,
  tenantId: string,
  rango: Rango,
  clave: string,
  agrupacion: Granularidad,
  hoy = new Date(),
) {
  const desde = claveFechaEnZona(rango.desde, rango.zona);
  const hasta = claveFechaEnZona(
    rango.hasta < hoy ? rango.hasta : hoy,
    rango.zona,
  );
  if (desde > hasta) return [];
  const unidad = unidades[agrupacion];
  if (
    diasEntreClaves(desde, hasta) >
    { dia: 1, semana: 7, mes: 28 }[agrupacion] * 5000
  ) {
    throw new BadRequestException(
      'Elegí un período más corto o una agrupación mayor para ver el gráfico.',
    );
  }
  return db.$queryRaw<Punto[]>`
    WITH lineas AS (
      SELECT date_trunc(${unidad}, (ot."fechaEmision" AT TIME ZONE 'UTC') AT TIME ZONE ${rango.zona}) AS periodo,
             ot.id, oti.subtotal, oti.cantidad, COALESCE(NULLIF(oti."cantidadUnidad", ''), 'Sin unidad') AS medida
      ${lineas(tenantId, rango)} AND ${producto} = ${clave} AND ot."fechaEmision" <= ${hoy}
    ), grupos AS (
      SELECT periodo, medida, GROUPING(medida) AS total, SUM(cantidad) AS cantidad,
             SUM(subtotal) AS ventas, COUNT(DISTINCT id)::int AS ordenes
      FROM lineas GROUP BY GROUPING SETS ((periodo), (periodo, medida))
    ), puntos AS (
      SELECT periodo, MAX(ventas) FILTER (WHERE total = 1) AS ventas,
             MAX(ordenes) FILTER (WHERE total = 1) AS ordenes,
             jsonb_object_agg(medida, cantidad) FILTER (WHERE total = 0) AS cantidades
      FROM grupos GROUP BY periodo
    ), eventos AS (
      SELECT date_trunc(${unidad}, e.fecha AT TIME ZONE ${rango.zona}) AS periodo,
             jsonb_agg(jsonb_build_object('fecha', to_char(e.fecha AT TIME ZONE ${rango.zona}, 'YYYY-MM-DD'),
                                          'tipo', e.tipo) ORDER BY e.fecha, e.id) AS lista
      FROM "ProductoCambioPrecio" e
      JOIN "Producto" prod ON prod.id = e."productoId" AND prod."tenantId" = ${tenantId}::uuid
      WHERE e."productoId" = ${clave.startsWith('h-') ? null : clave}::uuid
        AND e.fecha >= ${rango.desde} AND e.fecha < ${finExclusivo(rango)} AND e.fecha <= ${hoy}
      GROUP BY 1
    )
    SELECT to_char(cal.periodo, 'YYYY-MM-DD') AS fecha, COALESCE(p.ventas,0)::float8 AS ventas,
           COALESCE(p.ordenes,0) AS ordenes, COALESCE(p.cantidades, '{}'::jsonb) AS cantidades,
           COALESCE(e.lista, '[]'::jsonb) AS "eventosPrecio"
    FROM generate_series(date_trunc(${unidad}, ${desde}::date::timestamp),
                         date_trunc(${unidad}, ${hasta}::date::timestamp), ${'1 ' + unidad}::interval) cal(periodo)
    LEFT JOIN puntos p USING (periodo)
    LEFT JOIN eventos e USING (periodo) ORDER BY cal.periodo
  `;
}
