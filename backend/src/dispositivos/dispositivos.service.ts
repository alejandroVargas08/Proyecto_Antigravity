import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Dispositivo } from '../database/entities/dispositivo.entity';
import { MqttService } from '../mqtt/mqtt.service';

@Injectable()
export class DispositivosService {
  constructor(
    @InjectRepository(Dispositivo)
    private readonly dispositivoRepository: Repository<Dispositivo>,
    private readonly mqttService: MqttService,
  ) {}

  // Listar todos los dispositivos registrados
  async findAll(): Promise<Dispositivo[]> {
    // Si no hay dispositivos, creamos el bombillo por defecto para arrancar
    const count = await this.dispositivoRepository.count();
    if (count === 0) {
      await this.inicializarDispositivosPorDefecto();
    }
    return this.dispositivoRepository.find();
  }

  // Obtener la información de un dispositivo específico
  async findOne(id: number): Promise<Dispositivo> {
    const dispositivo = await this.dispositivoRepository.findOne({ where: { id } });
    if (!dispositivo) {
      throw new NotFoundException(`Dispositivo con ID ${id} no encontrado.`);
    }
    return dispositivo;
  }

  // Controlar el estado del actuador (ON / OFF)
  async control(id: number, accion: string): Promise<any> {
    if (accion !== 'ON' && accion !== 'OFF') {
      throw new BadRequestException('Acción inválida. Debe ser "ON" u "OFF".');
    }

    const dispositivo = await this.findOne(id);
    
    // Actualizar el estado del actuador en la base de datos
    dispositivo.estadoActual = accion;
    await this.dispositivoRepository.save(dispositivo);

    // Enviar el comando al ESP32 por MQTT en segundo plano
    const publicado = this.mqttService.publicarControl(accion);

    return {
      exito: true,
      mensaje: `Comando ${accion} transmitido al dispositivo ${dispositivo.nombre}`,
      estadoActual: accion,
      mqttDespachado: publicado
    };
  }

  // Obtener estado actual en tiempo real de un dispositivo
  async getEstado(id: number): Promise<any> {
    const dispositivo = await this.findOne(id);
    return {
      dispositivoId: dispositivo.id,
      nombre: dispositivo.nombre,
      estadoActual: dispositivo.estadoActual,
      timestamp: new Date()
    };
  }

  // Helper para inicializar dispositivos y que la base de datos no empiece vacía
  private async inicializarDispositivosPorDefecto() {
    const bombillo = new Dispositivo();
    bombillo.id = 1;
    bombillo.nombre = 'Actuador Bombillo Inteligente';
    bombillo.tipo = 'BOMBILLO';
    bombillo.estadoActual = 'OFF';

    const sensor = new Dispositivo();
    sensor.id = 2;
    sensor.nombre = 'Sensor de Señal IoT ESP32';
    sensor.tipo = 'SENSOR';
    sensor.estadoActual = 'ON';

    await this.dispositivoRepository.save([bombillo, sensor]);
  }
}
