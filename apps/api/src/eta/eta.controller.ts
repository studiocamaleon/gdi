import { contextoLoteTablero } from '../ordenes-trabajo/tablero-contexto-lote';
import { RequiereCapacidad } from '../suscripciones/capacidad.guard';
import { Controller, Get, Post, Query } from '@nestjs/common';
import { CurrentSession } from '../auth/current-auth.decorator';
import type { CurrentAuth } from '../auth/auth.types';
import { EtaService } from './eta.service';
import { Permiso, RequiereVista } from '../auth/permiso.decorator';

@Permiso("produccion.planificacion.ver")
@RequiereCapacidad('eta_capacidad')
@Controller('eta')
export class EtaController {
  constructor(private readonly eta: EtaService) {}

  /** Contexto y reloj del servidor para la previsión comercial. No reserva capacidad. */
  @Permiso('produccion.planificacion.ver', 'comercial.ordenes.ver', 'comercial.presupuestos.ver')
  @Get('contexto-prevision')
  async contextoPrevision(@CurrentSession() auth: CurrentAuth) {
    const contexto = await this.eta.contextoSimulacion(auth.tenantId);
    const detalle = auth.permisos?.has('produccion.planificacion.ver');
    const ids = [...new Set(contexto.items.flatMap((i) => i.loteEntregaId ?? []))];
    const lotes = detalle && ids.length
      ? await this.eta.lotesPrevision(auth.tenantId, ids)
      : null;
    return {
      ...contexto,
      // La previsión necesita ocupación y dependencias, no la identidad comercial
      // de los trabajos que ya están en el taller.
      items: contexto.items.map((item) => {
        if (!detalle) return { ...item, nombre: 'Trabajo programado', ordenNumero: '' };
        if (!item.loteEntregaId) return item;
        return {
          ...item,
          loteEntrega: contextoLoteTablero({
            parentItemId: item.parentItemId ?? null,
            loteEntrega: lotes?.get(item.loteEntregaId),
          }),
        };
      }),
      ahora: contexto.ahora.toISOString(),
      medianas: [...contexto.medianas],
      noLaborables: [...contexto.noLaborables],
    };
  }

  /** Precisión de las promesas cerradas (opcional: rango por congeladaEl). */
  @Get('precision')
  precision(
    @CurrentSession() auth: CurrentAuth,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    return this.eta.precision(auth, { desde, hasta });
  }

  /** Serie diaria de la cola por estación (F2). */
  @Get('colas')
  colas(
    @CurrentSession() auth: CurrentAuth,
    @Query('estacion') estacionKey?: string,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
  ) {
    return this.eta.seriesColas(auth.tenantId, { estacionKey, desde, hasta });
  }

  /** Salud del modelo: cobertura + sesgo de duración por familia (F3). */
  @Get('salud')
  salud(@CurrentSession() auth: CurrentAuth) {
    return this.eta.saludModelo(auth.tenantId);
  }

  /** Dispara la foto del día para este tenant (backfill / "actualizar ahora"). */
  @Post('snapshot')
  @Permiso("produccion.supervisar")
  @RequiereVista("produccion.planificacion.ver")
  async snapshot(@CurrentSession() auth: CurrentAuth) {
    const ok = await this.eta.snapshotDiario(auth.tenantId);
    return { ok };
  }
}
