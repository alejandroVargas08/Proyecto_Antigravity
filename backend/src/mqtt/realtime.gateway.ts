import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: '*', // Permitir todas las conexiones cors en desarrollo
  },
})
export class RealtimeGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server: Server;
  private logger: Logger = new Logger('RealtimeGateway');

  afterInit(server: Server) {
    this.logger.log('Servidor WebSocket Inicializado con éxito en el puerto por defecto');
  }

  handleConnection(client: Socket, ...args: any[]) {
    this.logger.log(`Cliente conectado al HUD Realtime: ${client.id}`);
    // Emitir confirmación de conexión exitosa
    client.emit('conexion_status', { conectado: true, socketId: client.id });
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Cliente desconectado del HUD: ${client.id}`);
  }

  // Método auxiliar para difundir datos a todos los clientes conectados
  broadcast(event: string, payload: any) {
    if (this.server) {
      this.server.emit(event, payload);
    }
  }
}
