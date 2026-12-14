import { BadRequestException, ForbiddenException } from '@nestjs/common';
import Decimal from 'decimal.js';
import type { CurrentAuth } from '../auth/auth.types';
import type { TipoCambioSnapshot } from '../cotizaciones/tipo-cambio.types';
import { factorCambioMaterial } from '../cotizaciones/tipo-cambio.service';
import type { PrismaService } from '../prisma/prisma.service';
import { nombreMaterialCompra } from '../compras/nombre-material-compra';
import {
  dimensionesMaterial,
  materialPriceContext,
  materialPriceInUnit,
  materialUnitConversion,
} from '../inventario/material-units';
import { precioPapelCortado } from '../inventario/precio-papel-cortado';
import { resolverFormatoFisicoMaterial } from '../motor-universal/nesting-dispatcher';
import type { TrabajoMedidaDto } from './trabajo-medida.dto';
import { MAX_PIEZAS_ACOMODO, medirPiezas } from './piezas-medida';
import { acomodarRectangulos } from './acomodo-rectangular';

export function validarMedidas(dto: TrabajoMedidaDto) {
  if (!dto.formato) return;
  const medida = medirPiezas(dto.formato.piezas);
  if (!medida || !['unidad', 'm2'].includes(dto.unidad))
    throw new BadRequestException(
      'Revisá las medidas y la cantidad de piezas del trabajo.',
    );
  const cantidad = dto.unidad === 'm2' ? medida.facturable : medida.unidades;
  if (cantidad < 0.01 || cantidad !== dto.cantidad)
    throw new BadRequestException(
      'La cantidad comercial debe coincidir con las medidas de las piezas.',
    );
  if (!dto.formato.varianteId) return;
  if (medida.unidades > MAX_PIEZAS_ACOMODO)
    throw new BadRequestException(
      `Para calcular el aprovechamiento dividí el trabajo en grupos de hasta ${MAX_PIEZAS_ACOMODO} piezas.`,
    );
  if (!dto.operaciones.some((o) => o.clave === dto.formato?.operacionClave))
    throw new BadRequestException(
      'Elegí el paso de producción que consume el soporte.',
    );
}

export async function calcularSoporte(
  prisma: PrismaService,
  auth: CurrentAuth,
  dto: TrabajoMedidaDto,
  cambio: TipoCambioSnapshot,
  decimales: number,
) {
  const formato = dto.formato;
  if (!formato?.varianteId) return null;
  if (
    ![
      'inventario.stock.ver',
      'inventario.materiales.ver',
      'inventario.movimientos.ver',
    ].some((p) => auth.permisos?.has(p))
  )
    throw new ForbiddenException(
      'Necesitás acceso al inventario para vincular un soporte.',
    );
  const v = await prisma.materiaPrimaVariante.findFirst({
    where: {
      tenantId: auth.tenantId,
      id: formato.varianteId,
      activo: true,
      materiaPrima: { tenantId: auth.tenantId, activo: true },
    },
    include: { materiaPrima: true },
  });
  if (!v)
    throw new BadRequestException(
      'El soporte elegido no está disponible. Revisá la variante.',
    );
  const contexto = materialPriceContext(v);
  const { width, height, length, isRoll } = dimensionesMaterial(contexto);
  const tipo = resolverFormatoFisicoMaterial({
    subfamilia: v.materiaPrima.subfamilia,
    materiaPrimaTemplateId: v.materiaPrima.templateId,
    materiaPrimaTipoTecnico: v.materiaPrima.tipoTecnico,
    unidadStock: contexto.unidadStock,
    atributosVarianteJson: contexto.atributos,
  });
  // Las plantillas de rollo guardan ancho y largo en unidades propias.
  // En catálogos anteriores la subfamilia puede ser genérica.
  const rollo = tipo === 'rollo' || isRoll;
  if (!width || (!rollo && !height))
    throw new BadRequestException(
      'Completá el ancho del rollo o las medidas de la hoja o placa en Inventario.',
    );
  const mm = (m: number) => Number((m * 1000).toFixed(6));
  const { margenMm: m, separacionMm: s, rotar } = formato;
  const acomodo = acomodarRectangulos(formato.piezas, {
    anchoMm: mm(width),
    altoMm: rollo ? null : mm(height!),
    margins: { leftMm: m, rightMm: m, topMm: m, bottomMm: m },
    spacing: { horizontalMm: s, verticalMm: s },
    allowRotation: rotar,
  });
  if (!acomodo)
    throw new BadRequestException(
      'Las piezas no entran en el soporte. Revisá las medidas, los márgenes y la rotación.',
    );
  if (rollo && length && acomodo.cantidadCalculada > length)
    throw new BadRequestException(
      'El trabajo supera el largo de un rollo. Dividí las piezas en lotes.',
    );
  const unidad = rollo ? 'metro_lineal' : 'hoja';
  const cambioStock = materialUnitConversion(
    contexto,
    unidad,
    contexto.unidadStock,
  );
  if (!cambioStock.ok)
    throw new BadRequestException(
      'Falta una conversión entre el soporte y su unidad de stock.',
    );
  const nombre = nombreMaterialCompra(v);
  const derivado = await precioPapelCortado(
    prisma,
    auth.tenantId,
    contexto.atributos ?? {},
  );
  if (derivado === null)
    throw new BadRequestException('Revisá la referencia al pliego de origen.');
  const precio = derivado
    ? { ok: true as const, precio: derivado.precio }
    : materialPriceInUnit(contexto, Number(v.precioReferencia), unidad);
  if (!precio.ok || precio.precio <= 0 || !Number.isFinite(precio.precio))
    throw new BadRequestException(
      'Revisá el precio de referencia y las equivalencias del soporte en Inventario.',
    );
  const unitario = new Decimal(precio.precio).mul(
    factorCambioMaterial(derivado ? derivado.moneda : v.moneda, cambio),
  );
  const cantidad = acomodo.cantidadCalculada;
  const costoTotal = unitario
    .mul(cantidad)
    .toDecimalPlaces(decimales)
    .toNumber();
  return {
    nestingResult: {
      ...acomodo,
      sustrato: { materialVarianteId: v.id, nombre },
    },
    material: {
      slotCodigo: 'soporte_medida',
      slotNombre: 'Soporte del trabajo',
      tipoLineaCosto: 'MATERIAL' as const,
      materialVarianteId: v.id,
      materialSku: v.sku,
      materialNombre: v.sku,
      materialDisplayName: nombre,
      materiaPrimaId: v.materiaPrimaId,
      materiaPrimaNombre: v.materiaPrima.nombre,
      contextoUnidadesSnapshot: contexto,
      unidad,
      cantidad,
      precioUnitario: unitario.toNumber(),
      costoTotal,
    },
  };
}
