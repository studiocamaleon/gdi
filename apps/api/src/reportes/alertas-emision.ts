import type { Prisma } from '@prisma/client';
import type { FaltanteEmision } from '../ordenes-trabajo/trabajos-emision';
import type { Alerta } from './alertas.service';

export type OrdenEnEspera = { ordenId: string; numero: string; detalle: string };

function cantidad(valor: number, unidad: string | null) {
  const plural = valor !== 1 && ['hoja', 'placa', 'unidad', 'rollo'].includes(unidad ?? '');
  const sufijo = plural ? (unidad === 'unidad' ? 'unidades' : unidad + 's') : unidad;
  return [valor.toLocaleString('es-AR', { maximumFractionDigits: 8 }), sufijo].filter(Boolean).join(' ');
}

// Sólo sumamos si no se descuenta varias veces el mismo saldo libre.
function resumenMateriales(grupos: FaltanteEmision[][]) {
  const primero = grupos[0]?.[0];
  if (primero && grupos.every((g) => g.length === 1 &&
      g[0].varianteId === primero.varianteId && g[0].unidad === primero.unidad &&
      g[0].libre === 0 && g[0].faltante != null)) {
    const total = grupos.reduce((s, [m]) => s + (m.faltante ?? 0), 0);
    return `${total === 1 ? 'Falta' : 'Faltan'} ${cantidad(total, primero.unidad)} de ${primero.nombre}. ${primero.motivo ?? ''}`.trim();
  }
  return 'Revisá las cantidades, el stock y las fechas de reposición para calcular la entrega.';
}

export async function alertasEmision(
  db: Prisma.TransactionClient,
  tenantId: string,
  permisos?: ReadonlySet<string>,
): Promise<Alerta[]> {
  if (!permisos?.has('comercial.ordenes.ver')) return [];
  const inventario = permisos.has('inventario.materiales.ver') || permisos.has('inventario.stock.ver');
  const filas = await db.trabajoEmisionOt.findMany({
    where: { tenantId, espera: { not: null }, orden: { tenantId } },
    orderBy: { orden: { numero: 'asc' } },
    select: {
      ordenId: true, espera: true, faltantes: inventario,
      orden: { select: { numero: true, estado: true, fechaEntrega: true } },
    },
  });
  const alertas: Alerta[] = [];
  const errores = filas.filter((t) => t.espera === 'error');
  if (errores.length) {
    alertas.push({
      id: 'emision-revision', severidad: 'critico', reporte: 'produccion',
      titulo: errores.length === 1 ? '1 orden necesita revisión' : `${errores.length} órdenes necesitan revisión`,
      detalle: 'Se agotaron los reintentos automáticos de planificación o aviso. Revisá la orden antes de reintentar.',
      ordenesEnEspera: errores.map((t) => ({ ordenId: t.ordenId, numero: t.orden.numero, detalle: '' })),
    });
  }
  const pendientes = filas.filter((t) => t.espera === 'materiales' &&
    !t.orden.fechaEntrega && ['pendiente', 'produccion'].includes(t.orden.estado));
  if (pendientes.length) {
    const grupos = pendientes.map((t) =>
      inventario && Array.isArray(t.faltantes) ? t.faltantes as FaltanteEmision[] : []);
    alertas.push({
      id: 'emision-materiales', severidad: 'atencion', reporte: 'produccion',
      titulo: pendientes.length === 1 ? '1 orden espera confirmación de materiales'
        : `${pendientes.length} órdenes esperan confirmación de materiales`,
      detalle: inventario ? resumenMateriales(grupos) : 'La fecha de entrega queda pendiente hasta confirmar los materiales.',
      ordenesEnEspera: pendientes.map((t, i) => ({
        ordenId: t.ordenId, numero: t.orden.numero,
        detalle: grupos[i].map((m) => m.faltante == null ? `${m.nombre} · Revisar cantidad`
          : `${cantidad(m.faltante, m.unidad)} de ${m.nombre}`).join(' · ') ||
          (inventario ? 'Revisar los materiales de la orden' : ''),
      })),
    });
  }
  return alertas;
}
