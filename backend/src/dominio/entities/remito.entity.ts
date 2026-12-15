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

  @ManyToOne(() => Estado, { nullable: true, eager: true })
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

  // 53.recibirRemito()
  recibirRemito(estado: Estado, _fecha: Date): void {
    this.setEstado(estado);
  }

  // 54.setEstado()
  setEstado(estado: Estado): void {
    this.estado = estado;
  }

  actualizarDocumentaciones(
    opcionesPorDoc: Map<number, string>,
    estados: Estado[],
    fechaHoraActual: Date,
    empleado: Empleado,
  ): Documentacion[] {
    return this.tomarDocumentacion().map((detalle) =>
      detalle.actualizarEstadoDoc(opcionesPorDoc, estados, fechaHoraActual, empleado),
    );
  }
}
