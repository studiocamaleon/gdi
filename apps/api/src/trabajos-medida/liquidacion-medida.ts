import Decimal from 'decimal.js';

type Tasa = { porcentaje: number; traslado?: string; baseCalculo?: string };
type Venta = {
  precio: number;
  cantidad: number;
  basePrecio: 'TOTAL' | 'UNITARIO';
  tipoPrecio: 'FINAL' | 'NETO';
  descuento?: { tipo: 'PORCENTAJE' | 'MONTO'; valor: number } | null;
};

/** A diferencia del catálogo, un trabajo a medida se liquida una sola vez
 * por el importe pactado para el conjunto. */
export function liquidarVentaMedida(
  dto: Venta,
  impuestos: Tasa[],
  comisiones: Tasa[],
  decimales: number,
  error: (mensaje: string) => Error = (mensaje) => new Error(mensaje),
) {
  const r = (v: Decimal.Value) =>
    new Decimal(v).toDecimalPlaces(decimales).toNumber();
  const externosPct = impuestos
    .filter((i) => i.traslado === 'POR_FUERA')
    .reduce((s, i) => s + i.porcentaje, 0);
  if (
    impuestos.some(
      (i) => i.traslado === 'POR_FUERA' && i.baseCalculo === 'BRUTO_COBRADO',
    )
  )
    throw error(
      'Los impuestos agregados al cliente deben calcularse sobre el neto. Revisá la configuración.',
    );
  const pactado = new Decimal(dto.precio).mul(
    dto.basePrecio === 'UNITARIO' ? dto.cantidad : 1,
  );
  const factor = new Decimal(1).add(new Decimal(externosPct).div(100));
  const netoLista = dto.tipoPrecio === 'FINAL' ? pactado.div(factor) : pactado;
  let descuento = new Decimal(0);
  if (dto.descuento) {
    if (dto.descuento.tipo === 'PORCENTAJE' && dto.descuento.valor > 100)
      throw error('El descuento no puede superar el 100%.');
    descuento =
      dto.descuento.tipo === 'PORCENTAJE'
        ? netoLista.mul(dto.descuento.valor).div(100)
        : new Decimal(dto.descuento.valor);
    if (descuento.gt(netoLista))
      throw error('El descuento supera el precio neto.');
  }
  const netoExacto = netoLista.sub(descuento);
  const total = r(
    dto.tipoPrecio === 'FINAL' && descuento.isZero()
      ? pactado
      : netoExacto.mul(factor),
  );
  const neto = r(netoExacto);
  const iva = r(new Decimal(total).sub(neto));
  const porcentaje = (p: { porcentaje: number; baseCalculo?: string }) =>
    new Decimal(p.baseCalculo === 'BRUTO_COBRADO' ? total : neto)
      .mul(p.porcentaje)
      .div(100);
  const internos = r(
    Decimal.sum(
      0,
      ...impuestos.filter((i) => i.traslado !== 'POR_FUERA').map(porcentaje),
    ),
  );
  const comision = r(Decimal.sum(0, ...comisiones.map(porcentaje)));

  return {
    total,
    neto,
    iva,
    internos,
    comision,
    descuento: r(descuento),
    netoLista: r(netoLista),
  };
}
