import { Injectable, ConflictException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { Usuario } from '../database/entities/usuario.entity';
import * as crypto from 'crypto';

@Injectable()
export class AuthService {
  private readonly salt = process.env.PASSWORD_SALT || 'cyber_salt_key_2026';

  constructor(
    @InjectRepository(Usuario)
    private readonly usuarioRepository: Repository<Usuario>,
    private readonly jwtService: JwtService,
  ) {}

  // Función para hashear contraseñas de forma segura usando crypto nativo
  private hashPassword(password: string): string {
    return crypto.createHmac('sha256', this.salt).update(password).digest('hex');
  }

  // Registrar un nuevo usuario en el sistema
  async register(body: any) {
    const { nombre, email, password } = body;
    
    const usuarioExistente = await this.usuarioRepository.findOne({ where: { email } });
    if (usuarioExistente) {
      throw new ConflictException('El correo electrónico ya está registrado.');
    }

    const nuevoUsuario = new Usuario();
    nuevoUsuario.nombre = nombre;
    nuevoUsuario.email = email;
    nuevoUsuario.password = this.hashPassword(password);

    const guardado = await this.usuarioRepository.save(nuevoUsuario);
    delete guardado.password; // Quitar password de la respuesta por seguridad
    
    return {
      exito: true,
      mensaje: 'Usuario registrado con éxito',
      usuario: guardado
    };
  }

  // Iniciar sesión y obtener token JWT
  async login(body: any) {
    const { email, password } = body;
    const usuario = await this.usuarioRepository.findOne({ where: { email } });

    if (!usuario) {
      throw new UnauthorizedException('Credenciales inválidas.');
    }

    const hashedInput = this.hashPassword(password);
    if (usuario.password !== hashedInput) {
      throw new UnauthorizedException('Credenciales inválidas.');
    }

    // Generar el payload del JWT
    const payload = { 
      sub: usuario.id, 
      email: usuario.email, 
      nombre: usuario.nombre 
    };

    return {
      exito: true,
      mensaje: 'Acceso autorizado',
      accessToken: this.jwtService.sign(payload),
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email
      }
    };
  }
}
