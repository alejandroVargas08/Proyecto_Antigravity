import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './auth/auth.module';
import { MqttModule } from './mqtt/mqtt.module';
import { DispositivosModule } from './dispositivos/dispositivos.module';
import { LecturasModule } from './lecturas/lecturas.module';

@Module({
  imports: [
    DatabaseModule,       // Enlace con PostgreSQL
    AuthModule,           // Gestión de usuarios y sesiones JWT
    MqttModule,           // Telemetría de sensores y comandos MQTT + WS
    DispositivosModule,   // Gestión de actuadores y controladores
    LecturasModule,       // Historial de lecturas de sensores
  ],
})
export class AppModule {}
