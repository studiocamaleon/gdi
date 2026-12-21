import { Prisma } from '@prisma/client';

/** Una OT emitida genera un cargo aunque todavía no haya vencido. */
export const ESTADOS_OT_CON_CARGO = [
  'pendiente',
  'produccion',
  'finalizada',
  'entregada',
];

/** Los comprobantes históricos sin OT representan ventas que no tienen otra
 * contrapartida comercial. Las facturas de una OT NO generan una segunda deuda.
 * Las notas heredan también el vínculo de su comprobante de origen. */
export const HISTORICO_SIN_ORDEN = {
  ordenId: null,
  ordenes: { none: {} },
  OR: [
    { comprobanteOrigenId: null },
    { comprobanteOrigen: { ordenId: null, ordenes: { none: {} } } },
  ],
} satisfies Prisma.ComprobanteWhereInput;

export const HISTORICO_VIGENTE = {
  ...HISTORICO_SIN_ORDEN,
  estado: 'emitido',
  anuladoEl: null,
} satisfies Prisma.ComprobanteWhereInput;

export const redondearSaldo = (n: number) => Math.round(n * 100) / 100;

export const disponibleComercial = (
  bruto: number,
  enOrdenes: number,
  enHistoricos: number,
) => Math.max(0, redondearSaldo(bruto - enOrdenes - enHistoricos));

/** Un peso puede cubrir una OT y su factura, pero no otra venta histórica.
 * Los cobros directos están reservados a su orden, incluso en datos legacy. */
export async function saldoComercialCobro(
  tx: Prisma.TransactionClient,
  tenantId: string,
  cobroId: string,
) {
  const [cobro, historico] = await Promise.all([
    tx.cobro.findFirst({
      where: { id: cobroId, tenantId, anuladoEl: null },
      select: {
        montoBruto: true,
        ordenId: true,
        aplicacionesOrden: { select: { monto: true } },
      },
    }),
    tx.cobroImputacion.aggregate({
      where: {
        tenantId,
        cobroId,
        comprobante: {
          ...HISTORICO_VIGENTE,
          tipo: { in: ['factura', 'nota_debito'] },
        },
      },
      _sum: { monto: true },
    }),
  ]);
  const bruto = Number(cobro?.montoBruto ?? 0);
  const enOrdenes = cobro?.ordenId
    ? bruto
    : redondearSaldo(
        cobro?.aplicacionesOrden.reduce((s, a) => s + Number(a.monto), 0) ?? 0,
      );
  const enHistoricos = Number(historico._sum.monto ?? 0);
  return {
    bruto,
    enOrdenes,
    enHistoricos,
    libre: disponibleComercial(bruto, enOrdenes, enHistoricos),
  };
}

/** La deuda comercial de una orden: lo vendido menos lo cobrado, piso 0. */
export const deudaDe = (o: { total: unknown; cobradoTotal: unknown }) =>
  Math.max(
    0,
    redondearSaldo(Number(o.total ?? 0) - Number(o.cobradoTotal ?? 0)),
  );

/** Saldo de cuenta corriente sin cargar el historial de movimientos.
 * Cada cobro vigente cuenta una vez, incluso si todavía no se aplicó a una OT. */
export async function saldoComercialCliente(
  db: Prisma.TransactionClient,
  tenantId: string,
  clienteId: string,
) {
  const cliente = { tenantId, clienteId };
  const [ordenes, cobros, historicos] = await Promise.all([
    db.ordenTrabajo.aggregate({
      where: {
        ...cliente,
        estado: { in: ESTADOS_OT_CON_CARGO },
        total: { gt: 0 },
      },
      _sum: { total: true },
    }),
    db.cobro.aggregate({
      where: { ...cliente, anuladoEl: null },
      _sum: { montoBruto: true },
    }),
    db.comprobante.groupBy({
      by: ['tipo'],
      where: { ...cliente, ...HISTORICO_VIGENTE },
      _sum: { total: true },
    }),
  ]);
  const ventasAnteriores = historicos.reduce(
    (suma, c) =>
      suma + (c.tipo === 'nota_credito' ? -1 : 1) * Number(c._sum.total),
    0,
  );
  return redondearSaldo(
    Number(ordenes._sum.total) +
      ventasAnteriores -
      Number(cobros._sum.montoBruto),
  );
}
