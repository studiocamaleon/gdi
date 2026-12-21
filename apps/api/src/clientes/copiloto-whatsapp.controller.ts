import { Body, Controller, Header, HttpCode, Post } from '@nestjs/common';
import { IsString, IsUUID, MaxLength } from 'class-validator';
import type { CurrentAuth } from '../auth/auth.types';
import { CurrentSession } from '../auth/current-auth.decorator';
import { Permiso } from '../auth/permiso.decorator';
import { RequiereCapacidad } from '../suscripciones/capacidad.guard';
import { CopilotoWhatsappService } from './copiloto-whatsapp.service';

class SugerenciaDto {
  @IsUUID()
  empresaId!: string;

  @IsString()
  @MaxLength(1200)
  mensaje!: string;
}

@RequiereCapacidad('whatsapp_web')
@Controller('chrome-whatsapp')
export class CopilotoWhatsappController {
  constructor(private readonly copiloto: CopilotoWhatsappService) {}

  @Post('copiloto')
  @Permiso('crm.clientes.ver')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  sugerir(@CurrentSession() auth: CurrentAuth, @Body() datos: SugerenciaDto) {
    return this.copiloto.sugerir(auth, datos.empresaId, datos.mensaje);
  }
}
