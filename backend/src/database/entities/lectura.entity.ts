import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn } from 'typeorm';
import { Dispositivo } from './dispositivo.entity';

@Entity('lecturas')
export class Lectura {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'float' })
  valor: number;

  @CreateDateColumn({ type: 'timestamp', name: 'timestamp' })
  timestamp: Date;

  @Column({ type: 'integer', name: 'dispositivo_id' })
  dispositivoId: number;

  @ManyToOne(() => Dispositivo, (dispositivo) => dispositivo.lecturas, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'dispositivo_id' })
  dispositivo: Dispositivo;
}
