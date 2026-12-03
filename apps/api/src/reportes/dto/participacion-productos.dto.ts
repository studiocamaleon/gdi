import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { RangoReporteDto } from './rango-reporte.dto';

export class ParticipacionProductosDto extends RangoReporteDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  pagina?: number;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  buscar?: string;
}
