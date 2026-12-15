import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Remito, InformacionRemito } from './remito.entity';
import { ComisionMedica } from './comision-medica.entity';
import { CambioEstadoBolsin } from './cambio-estado-bolsin.entity';
import { Estado } from './estado.entity';
import { Empleado } from './empleado.entity';
import { Documentacion } from './documentacion.entity';

@Entity('bolsin')
export class Bolsin {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'nro_bolsin', unique: true })
  nroBolsin: string;

  @Column({ name: 'fecha', type: 'date' })
  fecha: Date;

  @Column({ name: 'peso', type: 'decimal', precision: 8, scale: 2, nullable: true })
  peso: number | null;

  @Column({ name: 'nro_precinto', type: 'varchar', nullable: true })
  nroPrecinto: string | null;

  @ManyToOne(() => ComisionMedica, { nullable: true, eager: true })
  @JoinColumn({ name: 'destino_id' })
  destino: ComisionMedica | null;

  @ManyToOne(() => ComisionMedica, { nullable: true, eager: true })
  @JoinColumn({ name: 'origen_id' })
  origen: ComisionMedica | null;

  @ManyToOne(() => Estado, { nullable: true, eager: true, cascade: ['insert'] })
  @JoinColumn({ name: 'estado_actual_id' })
  estadoActual: Estado | null;

  @OneToMany(() => Remito, (r) => r.bolsin, { eager: true })
  remitos: Remito[];

  @OneToMany(() => CambioEstadoBolsin, (c) => c.bolsin, { cascade: true, eager: true })
  cEstadosBolsin: CambioEstadoBolsin[];

  // ── Getters y consultas de dominio ─────────────────────────────────────

  getId(): number {
    return this.id;
  }

  getNroBolsin(): string {
    return this.nroBolsin;
  }

  getFecha(): Date {
    return this.fecha;
  }

  sosBolsin(bolsinId: number): boolean {
    return this.id === bolsinId;
  }

  // 17.getCMOrigen()
  getCMOrigen(): ComisionMedica | null {
    return this.origen;
  }

  getCMDestino(): ComisionMedica | null {
    return this.destino;
  }

  getNombreCMOrigen(): string | null {
    return this.getCMOrigen()?.getNombre() ?? null;
  }

  getNombreCMDestino(): string | null {
    return this.getCMDestino()?.getNombre() ?? null;
  }

  // 18.getNroPrecinto()
  getNroPrecinto(): string | null {
    return this.nroPrecinto;
  }

  getRemitos(): Remito[] {
    return this.remitos ?? [];
  }

  getCambioEstadoActual(): CambioEstadoBolsin | null {
    if (!this.cEstadosBolsin?.length) return null;
    const activo = this.cEstadosBolsin.find((ce) => ce.sosUltimo());
    if (activo) return activo;
    return this.cEstadosBolsin.reduce((prev, curr) =>
      curr.getFechaHoraInicio() > prev.getFechaHoraInicio() ? curr : prev,
    );
  }

  getEstadoActual(): Estado | null {
    return this.estadoActual ?? this.getCambioEstadoActual()?.getEstado() ?? null;
  }

  getNombreEstadoActual(): string | null {
    return this.getEstadoActual()?.getNombre() ?? null;
  }

  // 12.sosEnviado()
  sosEnviado(): boolean {
    return this.getEstadoActual()?.esEnviado() ?? false;
  }

  // 16.esTuCMDestino()
  esTuCMDestino(cm: ComisionMedica): boolean {
    return this.destino?.sosIgualA(cm) ?? false;
  }

  // 24.obtenerInformacionRemito()
  obtenerInformacionRemito(): InformacionRemito[] {
    return this.getRemitos().map((r) => r.obtenerInformacion());
  }

  obtenerDocumentaciones(): Documentacion[] {
    return this.getRemitos().flatMap((r) => r.obtenerDocumentaciones());
  }

  // ── Patrón State (Contexto Bolsín) ─────────────────────────────────────

  setEstado(estado: Estado): void {
    this.estadoActual = estado;
  }

  setCambioEstado(cambioEstado: CambioEstadoBolsin): void {
    if (!this.cEstadosBolsin) {
      this.cEstadosBolsin = [];
    }
    this.cEstadosBolsin.push(cambioEstado);
  }

  registrarRecepcion(empleadoLogueado: Empleado, fechaHoraActual: Date): void {
    const estado = this.getEstadoActual();
    if (!estado) {
      throw new Error(`El bolsín ${this.nroBolsin} no tiene un estado actual asignado`);
    }
    estado.registrarRecepcion(
      empleadoLogueado,
      this,
      fechaHoraActual,
      this.cEstadosBolsin ?? [],
    );
  }

  recibirRemitos(
    empleadoLogueado: Empleado,
    fechaHoraActual: Date,
    opcionesPorDoc: Map<number, string>,
  ): Documentacion[] {
    return this.getRemitos().flatMap((remito) =>
      remito.recibirRemito(empleadoLogueado, fechaHoraActual, opcionesPorDoc),
    );
  }
}
