import { IsIn, Matches } from 'class-validator';
import { RangoReporteDto } from './rango-reporte.dto';
import type { Granularidad } from '../periodo';

export class RendimientoProductoDto extends RangoReporteDto {
  @Matches(/^(?:[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|h-[0-9a-f]{32})$/)
  producto!: string;

  @IsIn(['dia', 'semana', 'mes'])
  agrupacion!: Granularidad;
}
