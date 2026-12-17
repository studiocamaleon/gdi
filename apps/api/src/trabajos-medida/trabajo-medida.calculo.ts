import { liquidarVentaMedida } from './liquidacion-medida';
import {
  cargosDeOperacion,
  type DefinicionPasoMedida,
} from './produccion-medida';
import { BadRequestException } from '@nestjs/common';
import Decimal from 'decimal.js';
import type { TrabajoMedidaDto } from './trabajo-medida.dto';
import type {
  ImpuestoSnapshot,
  ComisionSnapshot,
} from '../productos-servicios/precio/aplicar-precio.types';

/** Precio pactado: ninguna carga interna hace gross-up ni cambia ese precio. */
export function calcularTrabajoMedida(
  dto: TrabajoMedidaDto,
  tarifas: Map<string, number>,
  impuestos: ImpuestoSnapshot[],
  comisiones: ComisionSnapshot[],
  decimales: number,
  costoSoporte = 0,
  definiciones = new Map<string, DefinicionPasoMedida>(),
) {
  const r = (v: Decimal.Value) =>
    new Decimal(v).toDecimalPlaces(decimales).toNumber();
  const operaciones = dto.operaciones.map((o) => {
    if (o.horas != null && o.horas > 0 && !o.centroCostoId)
      throw new BadRequestException(
        `Elegí el centro de costo para las horas de «${o.nombre}».`,
      );
    const tarifa = o.centroCostoId ? tarifas.get(o.centroCostoId) : 0;
    if (o.centroCostoId && tarifa == null && (o.horas ?? 0) > 0)
      throw new BadRequestException(
        `El centro de «${o.nombre}» no tiene una tarifa vigente publicada.`,
      );
    const costo = r(new Decimal(o.horas ?? 0).mul(tarifa ?? 0));
    const cargos = cargosDeOperacion(
      o,
      definiciones.get(o.clave),
      dto.cantidad,
      costo,
    ).map((c) => ({ ...c, monto: r(c.monto) }));
    return {
      ...o,
      cargos,
      tarifaHora: tarifa ?? 0,
      costo,
    };
  });
  let materiales = r(new Decimal(dto.costos.materiales).plus(costoSoporte));
  let otros = r(Decimal.sum(0, ...dto.costos.otros.map((o) => o.costo)));
  const horas = r(Decimal.sum(0, ...operaciones.map((o) => o.costo)));
  const cargos = r(
    Decimal.sum(0, ...operaciones.flatMap((o) => o.cargos.map((c) => c.monto))),
  );
  otros = r(new Decimal(otros).add(cargos));
  if (dto.costos.modo === 'TOTAL') {
    if (
      dto.costos.totalEstimado == null ||
      !Number.isFinite(dto.costos.totalEstimado)
    )
      throw new BadRequestException('Ingresá el costo total aproximado.');
    const minimo = r(new Decimal(horas).add(costoSoporte).add(cargos));
    if (r(dto.costos.totalEstimado) < minimo)
      throw new BadRequestException(
        costoSoporte && cargos
          ? 'El costo total aproximado debe cubrir el soporte, las horas y los cargos de los pasos activos.'
          : costoSoporte
            ? 'El costo total aproximado debe cubrir el soporte y las horas cargadas.'
            : cargos
              ? 'El costo total aproximado debe cubrir las horas y los cargos de los pasos activos.'
              : 'El costo total aproximado debe incluir al menos el costo de las horas cargadas.',
      );
    materiales = costoSoporte;
    otros = r(new Decimal(dto.costos.totalEstimado).sub(horas).sub(costoSoporte));
  }
  const costo = r(new Decimal(materiales).add(otros).add(horas));
  const { total, neto, iva, internos, comision, descuento, netoLista } =
    liquidarVentaMedida(
      dto,
      impuestos,
      comisiones,
      decimales,
      (mensaje) => new BadRequestException(mensaje),
    );
  const variables = r(
    new Decimal(materiales).add(otros).add(internos).add(comision),
  );
  const margen = r(new Decimal(neto).sub(costo).sub(internos).sub(comision));
  const contribucion = r(new Decimal(neto).sub(variables));
  if (
    [costo, total, neto, variables].some(
      (n) => !Number.isFinite(n) || Math.abs(n) >= 1e12,
    )
  )
    throw new BadRequestException('Los importes superan el máximo permitido.');
  return {
    operaciones,
    materiales,
    otros,
    horas,
    costo,
    total,
    neto,
    iva,
    internos,
    comision,
    variables,
    margen,
    contribucion,
    descuento,
    netoLista,
  };
}
