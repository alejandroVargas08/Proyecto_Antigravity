import { Controller, Get, Post, Body, Param, UseGuards, ParseIntPipe } from '@nestjs/common';
import { DispositivosService } from './dispositivos.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('dispositivos')
@UseGuards(JwtAuthGuard) // Asegurar todos los endpoints con JWT
export class DispositivosController {
  constructor(private readonly dispositivosService: DispositivosService) {}

  @Get()
  async getDispositivos() {
    return this.dispositivosService.findAll();
  }

  @Post(':id/control')
  async controlDispositivo(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { accion: 'ON' | 'OFF' },
  ) {
    return this.dispositivosService.control(id, body.accion);
  }

  @Get(':id/estado')
  async getEstadoDispositivo(@Param('id', ParseIntPipe) id: number) {
    return this.dispositivosService.getEstado(id);
  }
}
