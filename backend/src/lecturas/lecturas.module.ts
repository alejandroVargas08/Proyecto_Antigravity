import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LecturasService } from './lecturas.service';
import { LecturasController } from './lecturas.controller';
import { Lectura } from '../database/entities/lectura.entity';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Lectura]),
    AuthModule, // Habilitar validaciones de seguridad
  ],
  providers: [LecturasService],
  controllers: [LecturasController],
})
export class LecturasModule {}
