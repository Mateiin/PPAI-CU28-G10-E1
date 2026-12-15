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

export interface InformacionRemito {
  numero: string;
  documentaciones: InformacionDocumentacion[];
}

@Entity('remito')
export class Remito {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'numero', unique: true })
  numero: string;

  @Column({ name: 'fecha', type: 'date' })
  fecha: Date;

  @ManyToOne(() => Estado, { nullable: true, eager: true, cascade: ['insert'] })
  @JoinColumn({ name: 'estado_id' })
  estado: Estado | null;

  @ManyToOne(() => Bolsin, (b) => b.remitos, { nullable: true })
  @JoinColumn({ name: 'bolsin_id' })
  bolsin: Bolsin | null;

  @OneToMany(() => DetalleRemito, (d) => d.remito, { cascade: true, eager: true })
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
    return this.tomarDocumentacion().map((dr) => dr.getDocumentacion());
  }

  obtenerInformacion(): InformacionRemito {
    return {
      numero: this.getNumero(),
      documentaciones: this.tomarDocumentacion().map((dr) =>
        dr.obtenerInformacionDocumentacion(),
      ),
    };
  }

  // ── Patrón State (Contexto Remito) ─────────────────────────────────────

  setEstado(estado: Estado): void {
    this.estado = estado;
  }

  recibirRemito(
    empleadoLogueado: Empleado,
    fechaHoraActual: Date,
    opcionesPorDoc: Map<number, string>,
  ): Documentacion[] {
    if (!this.estado) {
      throw new Error(`El remito ${this.numero} no tiene un estado actual asignado`);
    }
    this.estado.recibirRemito(this);

    return this.tomarDocumentacion().map((detalle) =>
      detalle.actualizarEstadoDoc(empleadoLogueado, fechaHoraActual, opcionesPorDoc),
    );
  }
}
