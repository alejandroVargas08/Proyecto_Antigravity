import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Lectura } from './lectura.entity';

@Entity('dispositivos')
export class Dispositivo {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100 })
  nombre: string;

  @Column({ type: 'varchar', length: 50, default: 'ACTUADOR' })
  tipo: string; // Ejemplo: 'BOMBILLO', 'SENSOR_TEMPERATURA', etc.

  @Column({ type: 'varchar', length: 20, default: 'OFF', name: 'estado_actual' })
  estadoActual: string; // ON u OFF para el bombillo / estado del dispositivo

  @OneToMany(() => Lectura, (lectura) => lectura.dispositivo)
  lecturas: Lectura[];
}
