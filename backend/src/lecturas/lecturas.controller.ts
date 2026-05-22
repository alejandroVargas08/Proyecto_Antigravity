import { Controller, Get, UseGuards, Query } from '@nestjs/common';
import { LecturasService } from './lecturas.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('lecturas')
@UseGuards(JwtAuthGuard) // Asegurar telemetría con JWT
export class LecturasController {
  constructor(private readonly lecturasService: LecturasService) {}

  @Get()
  async getLecturas(@Query('dispositivoId') dispositivoId?: number) {
    if (dispositivoId) {
      return this.lecturasService.findByDispositivo(Number(dispositivoId));
    }
    return this.lecturasService.findAll();
  }
}
