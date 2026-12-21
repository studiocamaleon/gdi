import { RequiereCapacidad } from '../suscripciones/capacidad.guard';
import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Put,
  Query,
} from '@nestjs/common';
import { CurrentSession } from '../auth/current-auth.decorator';
import type { CurrentAuth } from '../auth/auth.types';
import { ReportesService } from './reportes.service';
import { RentabilidadService } from './rentabilidad.service';
import { CobranzaService } from './cobranza.service';
import { VentasService } from './ventas.service';
import { ProductoService } from './producto.service';
import { ReporteProduccionService } from './produccion.service';
import { AlertasService } from './alertas.service';
import { ClientesService } from './clientes.service';
import { EquipoService } from './equipo.service';
import { EmbudoService } from './embudo.service';
import { RangoReporteDto } from './dto/rango-reporte.dto';
import { RendimientoProductoDto } from './dto/rendimiento-producto.dto';
import { ParticipacionProductosDto } from './dto/participacion-productos.dto';
import { MixCategoriaDto } from './dto/mix-categoria.dto';
import { ActualizarUmbralesDto } from './dto/actualizar-umbrales.dto';
import { Permiso, RequiereVista } from '../auth/permiso.decorator';
import { OcultaMargenes } from '../auth/margenes.decorator';
import { EtaService } from '../eta/eta.service';

/**
 * Reportes (Inteligencia de negocio) — un endpoint por REPORTE. Cada uno
 * resuelve el rango y devuelve la `meta` honesta (fuente, límites, si hay
 * comparativa) junto a los datos. Ver docs/reportes-plan-backend.md §7.
 *
 * Entrar al módulo pide `reportes.ver`; el Resumen ejecutivo pide además el
 * suyo, porque junta el negocio entero en una pantalla y de fábrica es sólo
 * del Administrador. Los márgenes se podan aparte con @OcultaMargenes: un
 * vendedor puede leer sus ventas sin ver cuánto gana la imprenta en cada una.
 */
@OcultaMargenes()
@Permiso("reportes.comercial.ver")
@Controller('reportes/panel')
export class ReportesController {
  constructor(
    private readonly service: ReportesService,
    private readonly rentabilidad: RentabilidadService,
    private readonly cobranza: CobranzaService,
    private readonly ventas: VentasService,
    private readonly productos: ProductoService,
    private readonly produccionSvc: ReporteProduccionService,
    private readonly alertas: AlertasService,
    private readonly clientesSvc: ClientesService,
    private readonly equipoSvc: EquipoService,
    private readonly embudoSvc: EmbudoService,
    private readonly etaSvc: EtaService,
  ) {}

  /** El permiso específico del handler reemplaza @Permiso en Nest. Conserva
   * además la entrada al módulo, igual que el layout y el menú de Reportes. */
  private exigirAccesoModulo(auth: CurrentAuth) {
    if (![...(auth.permisos ?? [])].some(p => p.startsWith('reportes.') && p.endsWith('.ver')))
      throw new ForbiddenException(
        'No tenés permisos para acceder a Reportes.',
      );
  }

  /**
   * Resumen ejecutivo. Pide su propio permiso —pisa al `reportes.ver` del
   * controller—: es el único reporte que junta facturación, margen, punto de
   * equilibrio y alertas en una pantalla, y esa lectura completa del negocio
   * de fábrica la tiene sólo el Administrador.
   */
  @Permiso("reportes.resumen.ver")
  @OcultaMargenes(false)
  @RequiereCapacidad('reportes_resumen')
  @RequiereVista("reportes.resumen.ver")
  @Get('resumen')
  async resumen(
    @CurrentSession() auth: CurrentAuth,
    @Query() query: RangoReporteDto,
  ) {
    this.exigirAccesoModulo(auth);
    const { rango, anterior } = await this.service.resolverRango(
      auth.tenantId,
      query,
    );
    const rentabilidadPromise = this.rentabilidad.bloque(
      auth.tenantId,
      rango,
      anterior,
    );
    const [
      { actual, sinComparativa, deltas, equilibrioMensual },
      topClientes,
      topProductos,
      prodKpis,
      alertas,
      serie,
    ] = await Promise.all([
      rentabilidadPromise,
      this.ventas.topClientes(auth.tenantId, rango, 5),
      this.productos.topProductos(auth.tenantId, rango, 5),
      this.produccionSvc.resumenKpis(auth.tenantId, rango),
      this.alertas.activas(
        auth.tenantId,
        rango,
        new Date(),
        rentabilidadPromise.then((resultado) => resultado.actual),
        true,
        auth.permisos,
      ),
      this.ventas.serie(auth.tenantId, rango),
    ]);
    return {
      meta: this.service.metaBase(rango, anterior, 'Órdenes emitidas', {
        limites: this.rentabilidad.limites(actual),
        sinComparativa,
      }),
      rentabilidad: {
        ventas: actual.ventas,
        ventasConIva: actual.ventasConIva,
        ventasDeltaPct: deltas.ventasPct,
        margenBruto: actual.margenBruto,
        margenBrutoPct: actual.margenBrutoPct,
        margenBrutoDeltaPts: deltas.margenBrutoPts,
        costoTotal: actual.costoTotal,
        contribucion: actual.contribucion,
        contribucionPct: actual.contribucionPct,
        contribucionDeltaPts: deltas.contribucionPts,
        costosFijos: actual.costosFijos,
        equilibrioMensual,
        puntoEquilibrio: actual.puntoEquilibrio,
        avancePct: actual.avancePct,
      },
      produccion: prodKpis,
      serie,
      topClientes,
      topProductos,
      alertas,
    };
  }

  @RequiereCapacidad('reportes_resumen')
  @Permiso("reportes.comercial.ver")
  @Get('comercial')
  async comercial(
    @CurrentSession() auth: CurrentAuth,
    @Query() query: RangoReporteDto,
  ) {
    const { rango, anterior } = await this.service.resolverRango(
      auth.tenantId,
      query,
    );
    const comercial = await this.ventas.comercial(
      auth.tenantId,
      rango,
      anterior,
    );
    return {
      meta: this.service.metaBase(rango, anterior, 'Órdenes emitidas', {
        limites: [
          'Clientes nuevos: primera compra en el rango, verificada contra todo el historial. Clientes dormidos: situación actual sobre todo el historial.',
        ],
        sinComparativa: comercial.sinComparativa,
      }),
      ...comercial,
    };
  }

  @RequiereCapacidad('reportes_resumen')
  @Permiso("reportes.embudo.ver")
  @Get('embudo')
  async embudo(
    @CurrentSession() auth: CurrentAuth,
    @Query() query: RangoReporteDto,
  ) {
    const { rango, anterior } = await this.service.resolverRango(
      auth.tenantId,
      query,
    );
    const { otManualesFuera, ...embudo } = await this.embudoSvc.embudo(
      auth.tenantId,
      rango,
      anterior,
    );
    return {
      meta: this.service.metaBase(
        rango,
        anterior,
        'Presupuestos emitidos (cohorte)',
        {
          limites: this.embudoSvc.limites(otManualesFuera),
          sinComparativa: embudo.sinComparativa,
        },
      ),
      ...embudo,
    };
  }

  /**
   * Finanzas es rentabilidad pura: acá el margen no viaja de arrastre, ES el
   * contenido. Podarlo con @OcultaMargenes dejaría una pantalla de cascarones
   * vacíos, así que el permiso decide la puerta, no el relleno. Hasta ahora
   * esto lo tapaba sólo el front escondiendo el tab; ahora que es una ruta con
   * URL propia, el gate tiene que estar acá.
   */
  @Permiso("finanzas.ver_margenes")
  @RequiereCapacidad('reportes_finanzas')
  @RequiereVista("reportes.finanzas.ver")
  @Get('finanzas')
  async finanzas(
    @CurrentSession() auth: CurrentAuth,
    @Query() query: RangoReporteDto,
  ) {
    this.exigirAccesoModulo(auth);
    const { rango, anterior } = await this.service.resolverRango(
      auth.tenantId,
      query,
    );
    const [{ actual, sinComparativa, deltas, equilibrioMensual }, cobranza] = await Promise.all([
      this.rentabilidad.bloque(auth.tenantId, rango, anterior),
      this.cobranza.finanzas(auth, rango),
    ]);
    return {
      meta: this.service.metaBase(rango, anterior, 'Comprobantes y costos', {
        limites: [
          ...this.rentabilidad.limites(actual),
          ...this.cobranza.limites(),
        ],
        sinComparativa,
      }),
      rentabilidad: {
        ventas: actual.ventas,
        ventasConIva: actual.ventasConIva,
        ventasDeltaPct: deltas.ventasPct,
        costoTotal: actual.costoTotal,
        margenBruto: actual.margenBruto,
        margenBrutoPct: actual.margenBrutoPct,
        costosVariables: actual.costosVariables,
        contribucion: actual.contribucion,
        contribucionPct: actual.contribucionPct,
        costosFijos: actual.costosFijos,
        equilibrioMensual,
        puntoEquilibrio: actual.puntoEquilibrio,
        avancePct: actual.avancePct,
        gastoPorCategoria: actual.gastoPorCategoria,
      },
      cobranza,
    };
  }

  @RequiereCapacidad('reportes_produccion')
  @Permiso("reportes.produccion.ver")
  @Get('produccion')
  async produccion(
    @CurrentSession() auth: CurrentAuth,
    @Query() query: RangoReporteDto,
  ) {
    const { rango, anterior } = await this.service.resolverRango(
      auth.tenantId,
      query,
    );
    const prod = await this.produccionSvc.produccion(auth.tenantId, rango);
    return {
      meta: this.service.metaBase(rango, anterior, 'Pasos de producción', {
        limites: this.produccionSvc.limites(prod),
      }),
      ...prod,
    };
  }

  @RequiereCapacidad('reportes_produccion')
  @Permiso("reportes.resumen.ver")
  @Get('alertas')
  async alertasActivas(
    @CurrentSession() auth: CurrentAuth,
    @Query() query: RangoReporteDto,
  ) {
    const { rango, anterior } = await this.service.resolverRango(
      auth.tenantId,
      query,
    );
    const activas = await this.alertas.activas(
      auth.tenantId,
      rango,
      new Date(),
      undefined,
      Boolean(auth.permisos?.has('finanzas.ver_margenes')),
      auth.permisos,
    );
    return {
      meta: this.service.metaBase(
        rango,
        anterior,
        'Reglas sobre los agregados del período',
      ),
      activas,
    };
  }

  @RequiereCapacidad('reportes_comerciales')
  @Permiso("reportes.producto.ver")
  @Get('producto')
  async producto(
    @CurrentSession() auth: CurrentAuth,
    @Query() query: RangoReporteDto,
  ) {
    const { rango, anterior } = await this.service.resolverRango(
      auth.tenantId,
      query,
    );
    const producto = await this.productos.producto(auth.tenantId, rango);
    return {
      meta: this.service.metaBase(rango, anterior, 'Snapshot de cotización', {
        limites: this.productos.limites(),
      }),
      margenesVisibles: Boolean(auth.permisos?.has('finanzas.ver_margenes')),
      ...producto,
    };
  }

  @RequiereCapacidad('reportes_comerciales')
  @Permiso("reportes.producto.ver")
  @Get('producto/rendimiento')
  async rendimientoProducto(@CurrentSession() auth: CurrentAuth, @Query() query: RendimientoProductoDto) {
    const { rango } = await this.service.resolverRango(auth.tenantId, query);
    return this.productos.rendimiento(auth.tenantId, rango, query.producto, query.agrupacion);
  }

  @RequiereCapacidad('reportes_comerciales')
  @Permiso("reportes.producto.ver")
  @Get('producto/participacion')
  async participacionProductos(@CurrentSession() auth: CurrentAuth, @Query() query: ParticipacionProductosDto) {
    const { rango } = await this.service.resolverRango(auth.tenantId, query);
    return this.productos.participacion(auth.tenantId, rango, query.pagina ?? 1, query.buscar ?? '');
  }

  @RequiereCapacidad('reportes_comerciales')
  @Permiso("reportes.producto.ver")
  @Get('producto/mix-categoria')
  async mixCategoria(
    @CurrentSession() auth: CurrentAuth,
    @Query() query: MixCategoriaDto,
  ) {
    const { rango, anterior } = await this.service.resolverRango(
      auth.tenantId,
      query,
    );
    const drill = await this.productos.mixCategoria(
      auth.tenantId,
      rango,
      query.categoria,
    );
    return {
      meta: this.service.metaBase(rango, anterior, 'Snapshot de cotización'),
      ...drill,
    };
  }

  @RequiereCapacidad('reportes_comerciales')
  @Permiso("reportes.clientes.ver")
  @Get('clientes')
  async clientes(
    @CurrentSession() auth: CurrentAuth,
    @Query() query: RangoReporteDto,
  ) {
    const { rango, anterior } = await this.service.resolverRango(
      auth.tenantId,
      query,
    );
    const clientes = await this.clientesSvc.clientes(
      auth.tenantId,
      rango,
      anterior,
    );
    return {
      meta: this.service.metaBase(
        rango,
        anterior,
        'Órdenes emitidas (historial completo)',
        {
          limites: this.clientesSvc.limites(clientes.rfm.diasActivo),
          sinComparativa: clientes.sinComparativa,
        },
      ),
      margenesVisibles: Boolean(auth.permisos?.has('finanzas.ver_margenes')),
      ...clientes,
    };
  }

  @RequiereCapacidad('reportes_produccion')
  @Permiso("reportes.equipo.ver")
  @Get('equipo')
  async equipo(
    @CurrentSession() auth: CurrentAuth,
    @Query() query: RangoReporteDto,
  ) {
    const { rango, anterior } = await this.service.resolverRango(
      auth.tenantId,
      query,
    );
    const equipo = await this.equipoSvc.equipo(
      auth.tenantId,
      rango,
      // No usar el rol base para eludir el permiso específico de comisiones.
      Boolean(auth.permisos?.has('registros.ver_comisiones')),
    );
    return {
      meta: this.service.metaBase(
        rango,
        anterior,
        'Tramos de trabajo y pasos completados',
        {
          limites: this.equipoSvc.limites(),
        },
      ),
      margenesVisibles: Boolean(auth.permisos?.has('finanzas.ver_margenes')),
      ...equipo,
    };
  }

  @RequiereCapacidad('reportes_produccion')
  @Permiso("reportes.salud_eta.ver")
  @Get('salud-eta')
  async saludEta(
    @CurrentSession() auth: CurrentAuth,
    @Query() query: RangoReporteDto,
  ) {
    const { rango, anterior } = await this.service.resolverRango(
      auth.tenantId,
      query,
    );
    const [precision, salud] = await Promise.all([
      this.etaSvc.precisionEnRango(auth.tenantId, rango),
      this.etaSvc.saludModelo(auth.tenantId, rango),
    ]);
    return {
      meta: this.service.metaBase(
        rango,
        anterior,
        'Promesas ETA y tiempos medidos',
        {
          limites: [
            'La precisión usa promesas congeladas en el período que ya cerraron; la calibración usa pasos medidos completados en el mismo rango.',
          ],
        },
      ),
      precision,
      salud,
    };
  }

  @RequiereCapacidad('reportes_produccion')
  @Permiso("reportes.resumen.ver")
  @Get('umbrales')
  getUmbrales(@CurrentSession() auth: CurrentAuth) {
    return this.alertas.getUmbrales(auth.tenantId);
  }

  @RequiereCapacidad('reportes_produccion')
  @RequiereVista("reportes.resumen.ver")
  @Put('umbrales')
  @Permiso("reportes.resumen.ver")
  actualizarUmbrales(
    @CurrentSession() auth: CurrentAuth,
    @Body() payload: ActualizarUmbralesDto,
  ) {
    this.exigirAccesoModulo(auth);
    return this.alertas.actualizarUmbrales(auth.tenantId, payload);
  }
}
