import {
  Body,
  Controller,
  Delete,
  Put,
  Query,
  ParseIntPipe,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { CurrentSession } from '../auth/current-auth.decorator';
import type { CurrentAuth } from '../auth/auth.types';
import { Permiso, RequiereVista } from '../auth/permiso.decorator';
import {
  TrabajoMedidaDto,
  GuardarPlantillaMedidaDto,
  ActualizarPlantillaMedidaDto,
} from './trabajo-medida.dto';
import { TrabajosMedidaService } from './trabajos-medida.service';
import { PERMISO_TRABAJO_MEDIDA } from './trabajo-medida.permiso';

@Controller('trabajos-medida')
@Permiso(PERMISO_TRABAJO_MEDIDA)
@RequiereVista(
  'comercial.ordenes.gestionar',
  'comercial.presupuestos.gestionar',
)
export class TrabajosMedidaController {
  constructor(private readonly trabajos: TrabajosMedidaService) {}
  @Get('opciones') opciones(@CurrentSession() auth: CurrentAuth) {
    return this.trabajos.opciones(auth);
  }
  @Get('plantillas')
  plantillas(@CurrentSession() auth: CurrentAuth) {
    return this.trabajos.plantillas(auth);
  }

  @Post('plantillas')
  crearPlantilla(
    @CurrentSession() auth: CurrentAuth,
    @Body() dto: GuardarPlantillaMedidaDto,
  ) {
    return this.trabajos.guardarPlantilla(auth, dto);
  }

  @Put('plantillas/:id')
  actualizarPlantilla(
    @CurrentSession() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ActualizarPlantillaMedidaDto,
  ) {
    return this.trabajos.guardarPlantilla(auth, dto, {
      id,
      version: dto.version,
    });
  }

  @Delete('plantillas/:id')
  quitarPlantilla(
    @CurrentSession() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
    @Query('version', ParseIntPipe) version: number,
  ) {
    return this.trabajos.quitarPlantilla(auth, id, version);
  }

  @Get('recetas/:id') receta(
    @CurrentSession() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.trabajos.receta(auth, id);
  }
  @Get(':id') obtener(
    @CurrentSession() auth: CurrentAuth,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.trabajos.obtener(auth, id);
  }
  @Post('calcular') calcular(
    @CurrentSession() auth: CurrentAuth,
    @Body() dto: TrabajoMedidaDto,
  ) {
    return this.trabajos.calcular(auth, dto);
  }
  @Post('guardar') guardar(
    @CurrentSession() auth: CurrentAuth,
    @Body() dto: TrabajoMedidaDto,
  ) {
    return this.trabajos.guardar(auth, dto);
  }
}
