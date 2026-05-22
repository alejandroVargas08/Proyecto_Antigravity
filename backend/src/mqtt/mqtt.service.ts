import { Injectable, OnModuleInit, Logger, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as mqtt from 'mqtt';
import { Dispositivo } from '../database/entities/dispositivo.entity';
import { Lectura } from '../database/entities/lectura.entity';
import { RealtimeGateway } from './realtime.gateway';

@Injectable()
export class MqttService implements OnModuleInit {
  private client: mqtt.MqttClient;
  private readonly logger = new Logger('MqttService');

  constructor(
    @InjectRepository(Dispositivo)
    private readonly dispositivoRepository: Repository<Dispositivo>,

    @InjectRepository(Lectura)
    private readonly lecturaRepository: Repository<Lectura>,

    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  onModuleInit() {
    this.conectarBroker();
  }

  // Establecer conexión con el broker Mosquitto
  private conectarBroker() {
    const host = process.env.MQTT_HOST || 'localhost';
    const port = process.env.MQTT_PORT || '1883';
    const brokerUrl = `mqtt://${host}:${port}`;

    this.logger.log(`Estableciendo enlace de telemetría con MQTT Broker en: ${brokerUrl}`);

    this.client = mqtt.connect(brokerUrl, {
      clientId: 'scifi_backend_' + Math.random().toString(16).substring(2, 8),
      clean: true,
      connectTimeout: 4000,
      reconnectPeriod: 1000,
    });

    this.client.on('connect', () => {
      this.logger.log('📡 Enlace MQTT establecido exitosamente.');
      // Suscribirse a los tópicos definidos en las restricciones del proyecto
      this.client.subscribe('dispositivo/sensor/datos', (err) => {
        if (!err) this.logger.log('Suscrito a dispositivo/sensor/datos');
      });
      this.client.subscribe('dispositivo/bombillo/estado', (err) => {
        if (!err) this.logger.log('Suscrito a dispositivo/bombillo/estado');
      });
    });

    this.client.on('error', (err) => {
      this.logger.error('❌ Error de enlace en el bus de datos MQTT:', err.message);
    });

    this.client.on('message', async (topic, payload) => {
      try {
        const payloadStr = payload.toString();
        this.logger.log(`Mensaje recibido en [${topic}]: ${payloadStr}`);
        const data = JSON.parse(payloadStr);

        if (topic === 'dispositivo/sensor/datos') {
          await this.procesarLecturaSensor(data);
        } else if (topic === 'dispositivo/bombillo/estado') {
          await this.procesarEstadoBombillo(data);
        }
      } catch (error) {
        this.logger.error('Error al procesar mensaje MQTT entrante:', error.message);
      }
    });
  }

  // 1. Ingesta automática de lecturas de sensores
  private async procesarLecturaSensor(data: { dispositivoId: number; valor: number }) {
    const { dispositivoId, valor } = data;
    if (dispositivoId === undefined || valor === undefined) return;

    // Verificar que el dispositivo exista
    let dispositivo = await this.dispositivoRepository.findOne({ where: { id: dispositivoId } });
    if (!dispositivo) {
      this.logger.log(`Creando dispositivo virtual de entrada automático ID: ${dispositivoId}`);
      dispositivo = new Dispositivo();
      dispositivo.id = dispositivoId;
      dispositivo.nombre = `Dispositivo IoT Sensor #${dispositivoId}`;
      dispositivo.tipo = 'SENSOR';
      dispositivo.estadoActual = 'ON';
      await this.dispositivoRepository.save(dispositivo);
    }

    // Crear la lectura en la base de datos
    const nuevaLectura = new Lectura();
    nuevaLectura.dispositivoId = dispositivoId;
    nuevaLectura.valor = valor;
    nuevaLectura.timestamp = new Date();
    const guardada = await this.lecturaRepository.save(nuevaLectura);

    // Difundir la lectura en tiempo real vía WebSockets al Dashboard
    this.realtimeGateway.broadcast('lectura_recibida', {
      id: guardada.id,
      dispositivoId: guardada.dispositivoId,
      valor: guardada.valor,
      timestamp: guardada.timestamp,
    });
  }

  // 2. Sincronización de estado del bombillo/actuador
  private async procesarEstadoBombillo(data: { estado: string; timestamp?: string }) {
    const { estado } = data;
    if (!estado) return;

    // El bombillo tiene ID 1 por defecto en nuestro entorno IoT
    const bombilloId = 1;
    let bombillo = await this.dispositivoRepository.findOne({ where: { id: bombilloId } });
    if (!bombillo) {
      this.logger.log(`Inicializando dispositivo Actuador Bombillo #${bombilloId}`);
      bombillo = new Dispositivo();
      bombillo.id = bombilloId;
      bombillo.nombre = 'Actuador Bombillo Inteligente';
      bombillo.tipo = 'BOMBILLO';
      bombillo.estadoActual = estado;
      await this.dispositivoRepository.save(bombillo);
    } else {
      bombillo.estadoActual = estado;
      await this.dispositivoRepository.save(bombillo);
    }

    // Difundir el estado de conmutación en tiempo real a los dashboards
    this.realtimeGateway.broadcast('estado_bombillo', {
      dispositivoId: bombilloId,
      estado: estado,
      timestamp: new Date(),
    });
  }

  // Enviar comando de control MQTT al ESP32
  publicarControl(accion: 'ON' | 'OFF') {
    const topic = 'dispositivo/bombillo/control';
    const payload = JSON.stringify({ accion });
    
    this.logger.log(`Publicando comando de control a MQTT [${topic}]: ${payload}`);
    
    if (this.client && this.client.connected) {
      this.client.publish(topic, payload, { qos: 1, retain: true });
      return true;
    } else {
      this.logger.warn('⚠️ Broker MQTT desconectado. No se pudo publicar el comando.');
      return false;
    }
  }
}
