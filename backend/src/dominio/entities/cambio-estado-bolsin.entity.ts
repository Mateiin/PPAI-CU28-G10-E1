import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Empleado } from './empleado.entity';
import { Estado } from './estado.entity';
import { Bolsin } from './bolsin.entity';

@Entity('cambio_estado_bolsin')
export class CambioEstadoBolsin {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'fecha_hora_inicio', type: 'timestamp' })
  fechaHoraInicio: Date;

  @Column({ name: 'fecha_hora_fin', type: 'timestamp', nullable: true })
  fechaHoraFin: Date | null;

  @ManyToOne(() => Estado, { eager: true, cascade: ['insert'] })
  @JoinColumn({ name: 'estado_id' })
  estado: Estado;

  @ManyToOne(() => Empleado, { nullable: true, eager: true })
  @JoinColumn({ name: 'responsable_ce_id' })
  responsableCE: Empleado | null;

  @ManyToOne(() => Bolsin, (b) => b.cEstadosBolsin)
  @JoinColumn({ name: 'bolsin_id' })
  bolsin: Bolsin;

  // 52.new()
  static new(
    estado: Estado,
    fechaHoraInicio: Date,
    bolsin: Bolsin,
    responsableCE: Empleado | null = null,
  ): CambioEstadoBolsin {
    const cambioEstado = new CambioEstadoBolsin();
    cambioEstado.estado = estado;
    cambioEstado.fechaHoraInicio = fechaHoraInicio;
    cambioEstado.fechaHoraFin = null;
    cambioEstado.bolsin = bolsin;
    cambioEstado.responsableCE = responsableCE;
    return cambioEstado;
  }

  getFechaHoraInicio(): Date {
    return this.fechaHoraInicio;
  }

  getEstado(): Estado {
    return this.estado;
  }

  getNombreEstado(): string | null {
    return this.estado?.getNombre() ?? null;
  }

  // 13.sosUltimo()
  sosUltimo(): boolean {
    return this.fechaHoraFin === null;
  }

  // 50.setFechaHoraFin()
  setFechaHoraFin(fecha: Date): void {
    this.fechaHoraFin = fecha;
  }

  // 14.sosEnviado()
  sosEnviado(): boolean {
    return this.estado?.esEnviado() ?? false;
  }
}

export { CambioEstadoBolsin as ControlEstadoBolsin };
