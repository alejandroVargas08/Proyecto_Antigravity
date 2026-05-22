import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Lectura } from '../database/entities/lectura.entity';

@Injectable()
export class LecturasService {
  constructor(
    @InjectRepository(Lectura)
    private readonly lecturaRepository: Repository<Lectura>,
  ) {}

  // Obtener el historial completo de lecturas, limitando a las últimas 50 para optimizar el HUD
  async findAll(): Promise<Lectura[]> {
    return this.lecturaRepository.find({
      order: { timestamp: 'DESC' },
      take: 50,
    });
  }

  // Obtener lecturas específicas para un dispositivo
  async findByDispositivo(dispositivoId: number): Promise<Lectura[]> {
    return this.lecturaRepository.find({
      where: { dispositivoId },
      order: { timestamp: 'DESC' },
      take: 50,
    });
  }
}
