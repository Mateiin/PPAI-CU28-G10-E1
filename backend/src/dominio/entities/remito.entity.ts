import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { DetalleRemito } from './detalle-remito.entity';
import { Bolsin } from './bolsin.entity';
import { Estado } from './estado.entity';
import { Empleado } from './empleado.entity';
import { Documentacion, InformacionDocumentacion } from './documentacion.entity';
import type { OpcionDeRecepcion } from '../opciones-recepcion/opcion-de-recepcion';

export class InformacionRemito {
  constructor(
    readonly numero: string,
    readonly documentaciones: InformacionDocumentacion[],
  ) {}
}

@Entity('remito')
export class Remito {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'numero', unique: true })
  numero: string;

  @Column({ name: 'fecha', type: 'date' })
  fecha: Date;

  @ManyToOne('Estado', { nullable: true, eager: true, cascade: ['insert'] })
  @JoinColumn({ name: 'estado_id' })
  estado: Estado | null;

  @ManyToOne('Bolsin', 'remitos', { nullable: true })
  @JoinColumn({ name: 'bolsin_id' })
  bolsin: Bolsin | null;

  @OneToMany('DetalleRemito', 'remito', { cascade: true, eager: true })
  detallesRemito: DetalleRemito[];

  getId(): number {
    return this.id;
  }

  // 25.getNumero()
  getNumero(): string {
    return this.numero;
  }

  getEstado(): Estado | null {
    return this.estado;
  }

  // 26.tomarDocumentacion()
  tomarDocumentacion(): DetalleRemito[] {
    return this.detallesRemito ?? [];
  }

  obtenerDocumentaciones(): Documentacion[] {
    const documentaciones: Documentacion[] = [];
    for (const detalle of this.tomarDocumentacion()) {
      documentaciones.push(detalle.getDocumentacion());
    }
    return documentaciones;
  }

  obtenerInformacion(): InformacionRemito {
    const numero = this.getNumero();
    const documentaciones: InformacionDocumentacion[] = [];
    for (const detalle of this.tomarDocumentacion()) {
      documentaciones.push(detalle.obtenerInformacionDocumentacion());
    }
    return new InformacionRemito(numero, documentaciones);
  }

  // ── Patrón State (Contexto Remito) ─────────────────────────────────────

  setEstado(estado: Estado): void {
    this.estado = estado;
  }

  recibirRemito(
    empleadoLogueado: Empleado,
    fechaHoraActual: Date,
    opcionesPorDoc: Map<number, OpcionDeRecepcion>,
  ): Documentacion[] {
    if (!this.estado) {
      throw new Error(`El remito ${this.numero} no tiene un estado actual asignado`);
    }
    this.estado.recibirRemito(this);

    const documentaciones: Documentacion[] = [];
    for (const detalle of this.tomarDocumentacion()) {
      documentaciones.push(
        detalle.actualizarEstadoDoc(empleadoLogueado, fechaHoraActual, opcionesPorDoc),
      );
    }
    return documentaciones;
  }
}
