import { alertasEmision, type OrdenEnEspera } from './alertas-emision';
import { claveFechaEnZona } from '../common/zona';
import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { CapacidadesEmpresaService } from '../suscripciones/capacidades-empresa.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  RentabilidadService,
  type RentabilidadPeriodo,
} from './rentabilidad.service';
import { diasEntreClaves, diasDelRango, finExclusivo, type Rango } from './periodo';
import type { ActualizarUmbralesDto } from './dto/actualizar-umbrales.dto';
import { formatearMoneda } from '../common/moneda';
import { regionalDelTenant } from '../common/regional';
import {
  actividadClientes,
  DIAS_CLIENTE_DORMIDO,
  type ClienteDormido,
} from './actividad-clientes';

/**
 * Alertas — la capa de INTELIGENCIA del Panel: lee los agregados de los
 * reportes y los traduce a avisos accionables en lenguaje de dueño, con
 * severidad y link al reporte que los fundamenta. Umbrales configurables
 * por tenant. Ver docs/reportes-plan-backend.md §5.
 *
 * v1: las 5 reglas robustas con datos actuales. Las que dependen de
 * historia (margen de categoría cae N pts) o de marcado fino de tiempos
 * (eficiencia/utilización) llegan cuando esos datos maduren.
 */


export type Severidad = 'critico' | 'atencion' | 'info';
const ORDEN: Record<Severidad, number> = { critico: 0, atencion: 1, info: 2 };

export type Alerta = {
  id: string;
  severidad: Severidad;
  titulo: string;
  detalle: string;
  /** Tab del Panel que fundamenta la alerta. */
  reporte: 'finanzas' | 'comercial' | 'produccion' | 'producto';
  clientesDormidos?: ClienteDormido[];
  ordenesEnEspera?: OrdenEnEspera[];
};

export type Umbrales = {
  diasClienteDormido: number;
  deudaVencidaPctMax: number;
  concentracionPctMax: number;
  mesesTarifaVieja: number;
  razonTiemposPctMax: number;
  utilizacionPctMin: number;
  margenPctMin: number;
};

const DEFAULTS: Umbrales = {
  diasClienteDormido: DIAS_CLIENTE_DORMIDO,
  deudaVencidaPctMax: 20,
  concentracionPctMax: 50,
  mesesTarifaVieja: 3,
  razonTiemposPctMax: 150,
  utilizacionPctMin: 40,
  margenPctMin: 25,
};

@Injectable()
export class AlertasService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rentabilidad: RentabilidadService,
    private readonly capacidades: CapacidadesEmpresaService = new CapacidadesEmpresaService(
      prisma,
    ),
  ) {}

  async getUmbrales(
    tenantId: string,
    db: Prisma.TransactionClient = this.prisma,
  ): Promise<Umbrales> {
    const row = await db.configuracionInsights.findUnique({
      where: { tenantId },
    });
    if (!row) return { ...DEFAULTS };
    return {
      diasClienteDormido: row.diasClienteDormido,
      deudaVencidaPctMax: row.deudaVencidaPctMax,
      concentracionPctMax: row.concentracionPctMax,
      mesesTarifaVieja: row.mesesTarifaVieja,
      razonTiemposPctMax: row.razonTiemposPctMax,
      utilizacionPctMin: row.utilizacionPctMin,
      margenPctMin: row.margenPctMin,
    };
  }

  async actualizarUmbrales(
    tenantId: string,
    dto: ActualizarUmbralesDto,
  ): Promise<Umbrales> {
    return this.prisma.$transaction(async (tx) => {
      await this.capacidades.exigirOperacionTx(tx, tenantId, [
        'reportes_produccion',
      ]);
      const actual = await this.getUmbrales(tenantId, tx);
      const merged = { ...actual, ...limpiar(dto) };
      await tx.configuracionInsights.upsert({
        where: { tenantId },
        create: { tenantId, ...merged },
        update: merged,
      });
      return merged;
    });
  }

  /** "$ 12.345" en la moneda del tenant, para los detalles de las alertas. */
  private async dinero(tenantId: string): Promise<(n: number) => string> {
    const { moneda } = await regionalDelTenant(this.prisma, tenantId);
    return (n) => formatearMoneda(n, moneda, { decimales: 0 });
  }

  /** Evalúa todas las reglas y devuelve las alertas activas, más severas primero. */
  async activas(
    tenantId: string,
    rango: Rango,
    hoy: Date = new Date(),
    rentabilidadCalculada?: RentabilidadPeriodo | Promise<RentabilidadPeriodo>,
    incluirRentabilidad = true,
    permisos?: ReadonlySet<string>,
  ): Promise<Alerta[]> {
    const umbrales = await this.getUmbrales(tenantId);
    const hoyLocal = claveFechaEnZona(hoy, rango.zona);
    const grupos = await Promise.all([
      alertasEmision(this.prisma, tenantId, permisos),
      this.deudaVencida(tenantId, rango, umbrales, hoyLocal),
      this.clientesDormidos(tenantId, umbrales, hoyLocal, rango.zona),
      this.concentracion(tenantId, rango, umbrales),
      // La poda por nombre de campo no puede eliminar importes interpolados
      // en texto. No calcular ni devolver esta alerta sin acceso a márgenes.
      incluirRentabilidad
        ? this.puntoEquilibrio(tenantId, rango, hoyLocal, rentabilidadCalculada)
        : Promise.resolve([]),
      this.tarifasViejas(tenantId, umbrales, hoyLocal),
    ]);
    return grupos
      .flat()
      .sort((a, b) => ORDEN[a.severidad] - ORDEN[b.severidad]);
  }

  // 1. Deuda vencida > N% de la facturación del período. Deuda COMERCIAL:
  // órdenes finalizadas hace +30 días con saldo sin cobrar, contra lo
  // vendido finalizado del período.
  private async deudaVencida(
    tenantId: string,
    rango: Rango,
    u: Umbrales,
    hoyLocal: string,
  ): Promise<Alerta[]> {
    const [row] = await this.prisma.$queryRaw<
      Array<{ vencido: number; facturado: number }>
    >`
      SELECT
        (SELECT COALESCE(SUM(GREATEST(0, total - "cobradoTotal")), 0)::float8 FROM "OrdenTrabajo"
          WHERE "tenantId" = ${tenantId}::uuid
            AND estado IN ('finalizada', 'entregada')
            AND COALESCE("fechaVencimientoComercial", ("fechaFinalizada" AT TIME ZONE 'UTC' AT TIME ZONE ${rango.zona})::date)
                < (${hoyLocal}::date - 30)) AS vencido,
        (SELECT COALESCE(SUM(total), 0)::float8 FROM "OrdenTrabajo"
          WHERE "tenantId" = ${tenantId}::uuid
            AND estado IN ('finalizada', 'entregada')
            AND "fechaFinalizada" >= ${rango.desde} AND "fechaFinalizada" < ${finExclusivo(rango)}) AS facturado
    `;
    const vencido = row?.vencido ?? 0;
    const facturado = row?.facturado ?? 0;
    if (vencido <= 0) return [];
    const pct = facturado > 0 ? (vencido / facturado) * 100 : Infinity;
    if (pct <= u.deudaVencidaPctMax) return [];
    const dinero = await this.dinero(tenantId);
    return [
      {
        id: 'deuda-vencida',
        severidad: pct > u.deudaVencidaPctMax * 2 ? 'critico' : 'atencion',
        titulo: 'Deuda vencida alta',
        detalle:
          facturado > 0
            ? `${dinero(vencido)} vencidos (+30 días): ${Math.round(pct)}% de la facturación del período.`
            : `${dinero(vencido)} vencidos (+30 días) sin facturación en el período.`,
        reporte: 'finanzas',
      },
    ];
  }

  // 2. Clientes recurrentes que dejaron de comprar.
  private async clientesDormidos(
    tenantId: string,
    u: Umbrales,
    hoyLocal: string,
    zona: string,
  ): Promise<Alerta[]> {
    const { dormidos } = await actividadClientes(
      this.prisma, tenantId, hoyLocal, zona, u.diasClienteDormido,
    );
    if (!dormidos.length) return [];
    const cantidad = dormidos.length;
    return [
      {
        id: 'clientes-dormidos',
        severidad: 'atencion',
        titulo: cantidad === 1
          ? '1 cliente recurrente sin comprar'
          : `${cantidad} clientes recurrentes sin comprar`,
        detalle: `Al menos dos órdenes emitidas y más de ${u.diasClienteDormido} ${u.diasClienteDormido === 1 ? 'día' : 'días'} sin comprar.`,
        clientesDormidos: dormidos,
        reporte: 'comercial',
      },
    ];
  }

  // 3. Concentración de cartera en el top-3.
  private async concentracion(
    tenantId: string,
    rango: Rango,
    u: Umbrales,
  ): Promise<Alerta[]> {
    const rows = await this.prisma.$queryRaw<Array<{ facturado: number }>>`
      SELECT COALESCE(SUM(oti.subtotal), 0)::float8 AS facturado
      FROM "OrdenTrabajoItem" oti
      JOIN "OrdenTrabajo" ot ON ot.id = oti."ordenId"
      WHERE oti."parentItemId" IS NULL AND oti."tenantId" = ${tenantId}::uuid AND ot.estado NOT IN ('borrador', 'cancelada')
        AND ot."fechaEmision" >= ${rango.desde} AND ot."fechaEmision" < ${finExclusivo(rango)}
      GROUP BY ot."clienteId"
      ORDER BY facturado DESC
    `;
    const total = rows.reduce((a, r) => a + r.facturado, 0);
    if (total <= 0 || rows.length < 3) return [];
    const top3 = rows.slice(0, 3).reduce((a, r) => a + r.facturado, 0);
    const pct = (top3 / total) * 100;
    if (pct <= u.concentracionPctMax) return [];
    return [
      {
        id: 'concentracion',
        severidad: pct > 70 ? 'atencion' : 'info',
        titulo: 'Cartera concentrada',
        detalle: `Tus 3 clientes principales concentran el ${Math.round(pct)}% de la facturación del período.`,
        reporte: 'comercial',
      },
    ];
  }

  // 4. Por debajo del punto de equilibrio para lo transcurrido del período.
  private async puntoEquilibrio(
    tenantId: string,
    rango: Rango,
    hoyLocal: string,
    rentabilidadCalculada?: RentabilidadPeriodo | Promise<RentabilidadPeriodo>,
  ): Promise<Alerta[]> {
    const p = rentabilidadCalculada
      ? await rentabilidadCalculada
      : await this.rentabilidad.periodo(tenantId, rango);
    if (p.puntoEquilibrio === null || p.avancePct === null) return [];
    // Progreso esperado: fracción del período ya transcurrida (100% si es pasado).
    const total = diasDelRango(rango);
    const transcurridos = Math.min(total, Math.max(0,
      diasEntreClaves(claveFechaEnZona(rango.desde, rango.zona), hoyLocal) + 1,
    ));
    const esperadoPct =
      total > 0 ? Math.min(100, (transcurridos / total) * 100) : 100;
    if (p.avancePct >= esperadoPct) return [];
    const dinero = await this.dinero(tenantId);
    return [
      {
        id: 'punto-equilibrio',
        severidad: p.avancePct < esperadoPct / 2 ? 'critico' : 'atencion',
        titulo: 'Por debajo del punto de equilibrio',
        detalle: `Vas al ${Math.round(p.avancePct)}% del punto de equilibrio (${dinero(p.puntoEquilibrio)}); para lo transcurrido del período deberías ir cerca del ${Math.round(esperadoPct)}%.`,
        reporte: 'finanzas',
      },
    ];
  }

  // 5. Centros con tarifas sin actualizar hace muchos meses.
  private async tarifasViejas(
    tenantId: string,
    u: Umbrales,
    hoyLocal: string,
  ): Promise<Alerta[]> {
    const rows = await this.prisma.$queryRaw<
      Array<{ centro: string; ultimo: string }>
    >`
      SELECT cc.nombre AS centro, MAX(t.periodo) AS ultimo
      FROM "CentroCostoTarifaPeriodo" t
      JOIN "CentroCosto" cc ON cc.id = t."centroCostoId"
      WHERE t."tenantId" = ${tenantId}::uuid
      GROUP BY cc.nombre
    `;
    const [anio, mes] = hoyLocal.split('-').map(Number);
    const mesActual = anio * 12 + mes - 1;
    const viejos = rows.filter((r) => {
      const [y, m] = r.ultimo.split('-').map(Number);
      return mesActual - (y * 12 + (m - 1)) > u.mesesTarifaVieja;
    });
    if (viejos.length === 0) return [];
    return [
      {
        id: 'tarifas-viejas',
        severidad: 'atencion',
        titulo: 'Tarifas desactualizadas',
        detalle: `${viejos.length} centro(s) con tarifas de hace más de ${u.mesesTarifaVieja} meses: ${viejos
          .map((v) => v.centro)
          .slice(0, 4)
          .join(', ')}. Con inflación, estás subvaluando el costo.`,
        reporte: 'finanzas',
      },
    ];
  }
}

function limpiar(dto: ActualizarUmbralesDto): Partial<Umbrales> {
  const out: Partial<Umbrales> = {};
  for (const [k, v] of Object.entries(dto)) {
    if (typeof v === 'number') (out as Record<string, number>)[k] = v;
  }
  return out;
}
