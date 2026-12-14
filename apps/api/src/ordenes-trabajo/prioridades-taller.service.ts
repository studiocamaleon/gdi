import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { calcularProgreso } from '../common/progreso-produccion';
import { regionalDelTenant } from '../common/regional';
import { claveFechaEnZona } from '../common/zona';
import { PrismaService } from '../prisma/prisma.service';
import { fronterasEjecutablesDAG } from './fronteras-ejecutables';
import { productosComercialesConTrabajo } from './productos-comerciales';
import { pasosProgresoSelect } from './progreso-select';

const seleccion = (tenantId: string) =>
  ({
    numero: true,
    estado: true,
    fechaEntrega: true,
    produccionControlada: true,
    cliente: { select: { nombre: true } },
    vendedor: { select: { nombreCompleto: true } },
    items: {
      where: { tenantId },
      orderBy: { ordenIndice: 'asc' },
      select: {
        id: true,
        parentItemId: true,
        nombre: true,
        cantidad: true,
        cantidadUnidad: true,
        fechaEntrega: true,
        entregadoEl: true,
        listoEnMostradorEl: true,
        pasos: {
          where: { tenantId },
          orderBy: { indice: 'asc' },
          select: {
            ...pasosProgresoSelect,
            id: true,
            indice: true,
            nodoClave: true,
            nombre: true,
            tipoEjecucion: true,
            estadoCompra: true,
            dependenciasEntrantes: {
              where: { tenantId },
              select: { predecesorPasoId: true },
            },
            gatesOperativos: {
              where: { tenantId },
              select: { tipo: true, estado: true },
            },
          },
        },
      },
    },
  }) as const satisfies Prisma.OrdenTrabajoSelect;

type Orden = Prisma.OrdenTrabajoGetPayload<{
  select: ReturnType<typeof seleccion>;
}>;
type Item = Orden['items'][number];
type Paso = Item['pasos'][number];
const cantidad = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });
// Las entregas son fechas de calendario (@db.Date), sin conversión de zona.
const fecha = (dia: Date | null) => dia?.toISOString().slice(0, 10) ?? null;

function situacion(item: Item, controlada: boolean, disponibles: Set<Paso>) {
  const { pasos } = item;
  if (item.entregadoEl) return { estado: 'Entregado', paso: '—' };
  if (item.listoEnMostradorEl)
    return { estado: 'Listo en mostrador', paso: '—' };
  if (!controlada) return { estado: 'Control manual', paso: '—' };
  if (!pasos.length) return { estado: 'Sin ruta', paso: '—' };
  if (pasos.every((p) => p.estado === 'hecho')) {
    const n = pasos.filter((p) => p.nestingLoteRol !== 'PARTICIPANTE').length;
    return {
      estado: 'Finalizado',
      paso: n ? `${n} de ${n} ${n === 1 ? 'paso' : 'pasos'}` : 'Lote terminado',
    };
  }
  for (const [clave, estado] of [
    ['bloqueado', 'Bloqueado'],
    ['en_curso', 'En curso'],
    ['pausado', 'Pausado'],
  ]) {
    const actual = pasos.find((p) => p.estado === clave);
    if (actual) return { estado, paso: actual.nombre };
  }
  const activos = pasos.filter((p) => disponibles.has(p));
  if (!activos.length)
    return { estado: 'En espera', paso: 'Revisar requisitos' };
  const compra = activos.find(
    (p) =>
      p.tipoEjecucion === 'tercerizado' &&
      ['pedido', 'recibido', 'entregado'].includes(
        p.estadoCompra?.toLowerCase() ?? '',
      ),
  );
  if (compra)
    return {
      estado:
        compra.estadoCompra?.toLowerCase() === 'pedido'
          ? 'Pedido a proveedor'
          : 'Recibido de proveedor',
      paso: compra.nombre,
    };
  return {
    estado: pasos.some((p) => p.estado === 'hecho')
      ? 'En producción'
      : 'Pendiente',
    paso: activos[0].nombre,
  };
}

function filaOrden(orden: Orden) {
  const pasos = orden.items.flatMap((item) => item.pasos);
  // Evaluar antes de agrupar preserva la secuencia propia de cada componente.
  const disponibles = new Set(
    orden.items.flatMap((item) => fronterasEjecutablesDAG(pasos, item.pasos)),
  );
  return {
    numero: orden.numero,
    entrega: fecha(orden.fechaEntrega),
    cliente: orden.cliente?.nombre ?? 'Sin cliente',
    vendedor: orden.vendedor?.nombreCompleto ?? '—',
    estado: orden.estado === 'produccion' ? 'En producción' : 'Pendiente',
    avance: calcularProgreso(pasos, orden.estado).porcentaje,
    items: productosComercialesConTrabajo(orden.items, true).map((item) => ({
      nombre: item.nombre,
      cantidad: `${cantidad.format(Number(item.cantidad))} ${item.cantidadUnidad}`,
      entrega: fecha(item.fechaEntrega ?? orden.fechaEntrega),
      avance: calcularProgreso(item.pasos, orden.estado).porcentaje,
      ...situacion(item, orden.produccionControlada, disponibles),
    })),
  };
}

export type PrioridadesTaller = Awaited<
  ReturnType<PrioridadesTallerService['consultar']>
>;

@Injectable()
export class PrioridadesTallerService {
  constructor(private readonly prisma: PrismaService) {}

  async consultar(tenantId: string) {
    // Una sola instantánea para las OT, sus ítems y sus pasos. No se ejecutan
    // las reconciliaciones del tablero ni se limita al período del calendario.
    const corte = new Date();
    const { empresa, zonaHoraria, ordenes } = await this.prisma.$transaction(
      async (tx) => {
        const empresa = await tx.tenant.findUniqueOrThrow({
          where: { id: tenantId },
          select: { nombre: true },
        });
        const { zonaHoraria } = await regionalDelTenant(tx, tenantId);
        const ordenes = await tx.ordenTrabajo.findMany({
          where: { tenantId, estado: { in: ['pendiente', 'produccion'] } },
          orderBy: [
            { fechaEntrega: { sort: 'asc', nulls: 'last' } },
            { numero: 'asc' },
          ],
          select: seleccion(tenantId),
        });
        return { empresa: empresa.nombre, zonaHoraria, ordenes };
      },
      { isolationLevel: 'RepeatableRead' },
    );
    return {
      empresa,
      hoy: claveFechaEnZona(corte, zonaHoraria),
      hora: corte.toLocaleTimeString('es-AR', {
        timeZone: zonaHoraria,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }),
      ordenes: ordenes.map(filaOrden),
    };
  }
}
