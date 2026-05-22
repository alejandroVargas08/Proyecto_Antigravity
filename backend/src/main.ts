import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import * as dotenv from 'dotenv';
import * as path from 'path';

async function bootstrap() {
  // Cargar variables de entorno del archivo .env a nivel del workspace
  dotenv.config({ path: path.join(__dirname, '../../.env') });
  dotenv.config(); // Cargar local si existe

  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  // Configuración de CORS para el Dashboard y App Móvil
  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    credentials: true,
  });

  // Validaciones globales automáticas para DTOs
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
  }));

  const puerto = process.env.PORT || 3000;
  await app.listen(puerto);

  logger.log(`=======================================================`);
  logger.log(`🛰️  SERVIDOR IOT SCI-FI OPERATIVO EN EL PUERTO: ${puerto}`);
  logger.log(`📡 WebSocket HUD Gateway activo en WS://localhost:${puerto}`);
  logger.log(`=======================================================`);
}
bootstrap();
