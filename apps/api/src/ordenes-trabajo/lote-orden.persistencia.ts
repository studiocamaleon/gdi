import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import type { CrearOrdenTrabajoItemDto } from './dto/crear-orden-trabajo.dto';
import {
  marcaLoteOT,
  planificarLoteOT,
  type PedidoLoteOT,
  type PlanLoteOT,
} from './lote-orden';

type Cotizacion = {
  id: string;
  productoId?: string | null;
  snapshotJson: unknown;
  trazabilidadJson?: unknown;
  jobContextJson: unknown;
};
type Linea = PlanLoteOT['lineas'][number];

export function prepararLotesOrden(
  items: CrearOrdenTrabajoItemDto[],
  cotizaciones: Cotizacion[],
  pedidos: PedidoLoteOT[] | undefined,
  decimales: number,
  autorizado: boolean,
) {
  const lineas = new Map<string, Linea>();
  if (!pedidos?.length) return lineas;
  if (!autorizado)
    throw new ForbiddenException(
      'Para aplicar el aprovechamiento se requiere acceso a márgenes y materiales de la orden.',
    );
  const porId = new Map(cotizaciones.map((s) => [s.id, s]));
  const fuentes = items.map((item) => {
    const ci = porId.get(item.cotizacionItemId);
    const datos = ci?.snapshotJson as {
      ejecucion?: { costos?: unknown };
    } | null;
    return {
      nombre: item.nombre,
      productoId: ci?.productoId,
      trazabilidad: ci?.trazabilidadJson,
      costos: datos?.ejecucion?.costos,
      contexto: ci?.jobContextJson,
      cantidad: Number(item.cantidad),
      listo: item.listoEnMostrador,
      distribuido: !!item.planEntrega,
      asignado: !!item.asignacionesPersonal?.length,
    };
  });
  for (const pedido of pedidos) {
    if (
      pedido.participantes.some(
        (s) => !items[s.indice] || lineas.has(items[s.indice].cotizacionItemId),
      )
    )
      throw new BadRequestException(
        'Falta un producto o ya forma parte de otra agrupación.',
      );
    if (
      new Set(
        pedido.participantes
          .map((s) => items[s.indice].fechaEntrega)
          .filter(Boolean),
      ).size > 1
    )
      throw new BadRequestException(
        'Para agrupar productos tienen que compartir la fecha de entrega.',
      );
    let plan: PlanLoteOT;
    try {
      plan = planificarLoteOT(
        fuentes,
        pedido.participantes,
        decimales,
        'ot-' + randomUUID(),
      );
    } catch (e) {
      throw new BadRequestException(
        e instanceof Error ? e.message : 'Revisá la agrupación.',
      );
    }
    if (plan.pedido.huella !== pedido.huella)
      throw new ConflictException(
        'Cambió la cotización de la agrupación. Volvé a simular el aprovechamiento antes de guardar.',
      );
    for (const linea of plan.lineas)
      lineas.set(items[linea.indice].cotizacionItemId, linea);
  }
  return lineas;
}

// El cálculo se arma antes de abrir la transacción. Comprobamos la misma
// revisión bajo bloqueo para que una recotización concurrente no lo sustituya.
export async function comprobarLotesTx(
  tx: Prisma.TransactionClient,
  tenantId: string,
  versiones: Map<string, Date>,
) {
  if (!versiones.size) return;
  const rows = await tx.$queryRaw<Array<{ id: string; updatedAt: Date }>>`
    SELECT id, "updatedAt" FROM "CotizacionItem"
    WHERE "tenantId" = ${tenantId}::uuid AND id IN (${Prisma.join([...versiones.keys()].map((id) => Prisma.sql`${id}::uuid`))})
    ORDER BY id FOR SHARE`;
  if (
    rows.length !== versiones.size ||
    rows.some(
      (row) => versiones.get(row.id)?.getTime() !== row.updatedAt.getTime(),
    )
  )
    throw new ConflictException(
      'La cotización cambió durante el guardado. Volvé a simular el aprovechamiento.',
    );
}

export function congelarLote(linea?: Linea): Prisma.InputJsonValue | undefined {
  return linea
    ? (JSON.parse(JSON.stringify(linea.traza)) as Prisma.InputJsonValue)
    : undefined;
}

export function detalleLote(
  traza: unknown,
  snapshot: unknown,
  original: unknown,
  borrador: boolean,
) {
  if (!marcaLoteOT(traza)) return {};
  const { costos } = traza as Linea['traza'];
  if (!costos) return {};
  const resumen = snapshot as { ejecucion?: Record<string, unknown> };
  return {
    trazabilidad: traza,
    resumen: { ...resumen, ejecucion: { ...resumen.ejecucion, costos } },
    costoUnitario: costos.unitario,
    costoTotal: costos.total,
    ...(borrador && {
      individual: {
        costos: resumen.ejecucion?.costos,
        pasos: (original as { pasos?: unknown })?.pasos,
      },
    }),
  };
}
