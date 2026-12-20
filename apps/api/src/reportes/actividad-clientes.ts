import type { Prisma } from '@prisma/client';
import { claveFechaEnZona } from '../common/zona';
import { diasEntreClaves } from './periodo';

export const DIAS_CLIENTE_DORMIDO = 60;

export type ClienteDormido = {
  clienteId: string;
  cliente: string;
  ultimaCompra: string;
  diasSinComprar: number;
  historico: number;
};

/** El resumen y Comercial usan el mismo historial, sin recortarlo al período del reporte. */
export async function actividadClientes(
  db: Prisma.TransactionClient,
  tenantId: string,
  hoyLocal: string,
  zona: string,
  umbral?: number,
) {
  const [historia, diasLimite] = await Promise.all([
    db.$queryRaw<
      Array<{
        id: string;
        nombre: string;
        ordenes: number;
        primera: Date;
        ultima: Date;
      }>
    >`
      SELECT c.id, c.nombre, COUNT(*)::int AS ordenes,
             MIN(ot."fechaEmision") AS primera, MAX(ot."fechaEmision") AS ultima
      FROM "OrdenTrabajo" ot
      JOIN "Cliente" c ON c.id = ot."clienteId" AND c."tenantId" = ot."tenantId"
      WHERE ot."tenantId" = ${tenantId}::uuid AND ot.estado NOT IN ('borrador', 'cancelada')
        AND ot."fechaEmision" IS NOT NULL
      GROUP BY c.id, c.nombre
    `,
    umbral ??
      db.configuracionInsights
        .findUnique({
          where: { tenantId },
          select: { diasClienteDormido: true },
        })
        .then((config) => config?.diasClienteDormido ?? DIAS_CLIENTE_DORMIDO),
  ]);

  const dormidos: ClienteDormido[] = [];
  for (const h of historia) {
    if (h.ordenes < 2) continue;
    const ultimaCompra = claveFechaEnZona(h.ultima, zona);
    const diasSinComprar = diasEntreClaves(ultimaCompra, hoyLocal);
    if (diasSinComprar <= diasLimite) continue;
    dormidos.push({
      clienteId: h.id,
      cliente: h.nombre,
      ultimaCompra,
      diasSinComprar,
      historico: h.ordenes,
    });
  }
  dormidos.sort(
    (a, b) =>
      b.diasSinComprar - a.diasSinComprar ||
      a.cliente.localeCompare(b.cliente, 'es'),
  );
  return { historia, dormidos };
}
