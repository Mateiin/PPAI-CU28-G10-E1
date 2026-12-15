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

  getNombreEstadoActual(): string | null {
    return this.getCambioEstadoActual()?.getNombreEstado() ?? null;
  }

  // 12.sosEnviado()
  sosEnviado(): boolean {
    return this.getCambioEstadoActual()?.sosEnviado() ?? false;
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

  // ── Comportamiento y transiciones de recepción ─────────────────────────

  // 51.crearCEBolsin()
  crearCEBolsin(fecha: Date, estado: Estado, empleado: Empleado): void {
    if (!this.cEstadosBolsin) {
      this.cEstadosBolsin = [];
    }
    const actual = this.getCambioEstadoActual();
    if (actual && actual.sosUltimo()) {
      actual.setFechaHoraFin(fecha);
    }

    const nuevo = CambioEstadoBolsin.new(estado, fecha, this, empleado);
    this.cEstadosBolsin.push(nuevo);
  }

  // 49.registrarRecepcion()
  registrarRecepcion(estado: Estado, fechaHoraActual: Date, empleado: Empleado): void {
    this.crearCEBolsin(fechaHoraActual, estado, empleado);
  }

  recibirRemitos(estadoRemito: Estado, fechaHoraActual: Date): void {
    for (const remito of this.getRemitos()) {
      remito.recibirRemito(estadoRemito, fechaHoraActual);
    }
  }

  actualizarDocumentaciones(
    opcionesPorDoc: Map<number, string>,
    estados: Estado[],
    fechaHoraActual: Date,
    empleado: Empleado,
  ): Documentacion[] {
    return this.getRemitos().flatMap((remito) =>
      remito.actualizarDocumentaciones(opcionesPorDoc, estados, fechaHoraActual, empleado),
    );
  }
}
