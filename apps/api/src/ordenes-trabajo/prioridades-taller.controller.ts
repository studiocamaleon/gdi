import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import type { CurrentAuth } from '../auth/auth.types';
import { CurrentSession } from '../auth/current-auth.decorator';
import { Permiso } from '../auth/permiso.decorator';
import { RequiereCapacidades } from '../suscripciones/capacidad.guard';
import { generarPrioridadesTallerPdf } from './prioridades-taller.pdf';
import { PrioridadesTallerService } from './prioridades-taller.service';

@Controller('ordenes-trabajo/planificacion')
export class PrioridadesTallerController {
  constructor(private readonly prioridades: PrioridadesTallerService) {}

  @Get('prioridades.pdf')
  @Permiso('produccion.planificacion.ver')
  @RequiereCapacidades('planificacion_avanzada', 'documentos_pdf')
  async descargar(@CurrentSession() auth: CurrentAuth, @Res() res: Response) {
    const datos = await this.prioridades.consultar(auth.tenantId);
    res.setHeader('Cache-Control', 'private, no-store');
    if (!datos.ordenes.length) {
      res.status(204).end();
      return;
    }
    const pdf = generarPrioridadesTallerPdf(datos);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="prioridades-taller-${datos.hoy}.pdf"`,
    );
    res.end(pdf);
  }
}
