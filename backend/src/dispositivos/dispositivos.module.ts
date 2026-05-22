import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DispositivosService } from './dispositivos.service';
import { DispositivosController } from './dispositivos.controller';
import { Dispositivo } from '../database/entities/dispositivo.entity';
import { MqttModule } from '../mqtt/mqtt.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Dispositivo]),
    MqttModule, // Permitir comunicación directa con el bus de datos
    AuthModule, // Asegurar validaciones de guardianes
  ],
  providers: [DispositivosService],
  controllers: [DispositivosController],
})
export class DispositivosModule {}
