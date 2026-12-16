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
import type { OpcionDeRecepcion } from '../opciones-recepcion/opcion-de-recepcion';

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

  @ManyToOne('ComisionMedica', { nullable: true, eager: true })
  @JoinColumn({ name: 'destino_id' })
  destino: ComisionMedica | null;

  @ManyToOne('ComisionMedica', { nullable: true, eager: true })
  @JoinColumn({ name: 'origen_id' })
  origen: ComisionMedica | null;

  @ManyToOne('Estado', { nullable: true, eager: true, cascade: ['insert'] })
  @JoinColumn({ name: 'estado_actual_id' })
  estadoActual: Estado | null;

  @OneToMany('Remito', 'bolsin', { eager: true })
  remitos: Remito[];

  @OneToMany('CambioEstadoBolsin', 'bolsin', { cascade: true, eager: true })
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
    for (const cambioEstado of this.cEstadosBolsin) {
      if (cambioEstado.sosUltimo()) return cambioEstado;
    }
    let masReciente = this.cEstadosBolsin[0];
    for (let i = 1; i < this.cEstadosBolsin.length; i++) {
      const candidato = this.cEstadosBolsin[i];
      if (candidato.getFechaHoraInicio() > masReciente.getFechaHoraInicio()) {
        masReciente = candidato;
      }
    }
    return masReciente;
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
    const informacion: InformacionRemito[] = [];
    for (const remito of this.getRemitos()) {
      informacion.push(remito.obtenerInformacion());
    }
    return informacion;
  }

  obtenerDocumentaciones(): Documentacion[] {
    const documentaciones: Documentacion[] = [];
    for (const remito of this.getRemitos()) {
      documentaciones.push(...remito.obtenerDocumentaciones());
    }
    return documentaciones;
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
    opcionesPorDoc: Map<number, OpcionDeRecepcion>,
  ): Documentacion[] {
    const documentaciones: Documentacion[] = [];
    for (const remito of this.getRemitos()) {
      documentaciones.push(
        ...remito.recibirRemito(empleadoLogueado, fechaHoraActual, opcionesPorDoc),
      );
    }
    return documentaciones;
  }
}
