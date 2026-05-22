import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MqttService } from './mqtt.service';
import { RealtimeGateway } from './realtime.gateway';
import { Dispositivo } from '../database/entities/dispositivo.entity';
import { Lectura } from '../database/entities/lectura.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Dispositivo, Lectura]),
  ],
  providers: [MqttService, RealtimeGateway],
  exports: [MqttService],
})
export class MqttModule {}
