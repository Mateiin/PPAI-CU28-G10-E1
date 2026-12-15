import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { TipoDocumento } from './tipo-documento.entity';
import { CambioEstadoDocumentacion } from './cambio-estado-documentacion.entity';
import { Estado } from './estado.entity';
import { DetalleRemito } from './detalle-remito.entity';
import { Empleado } from './empleado.entity';

export interface InformacionDocumentacion {
  id: number;
  numero: string;
  asunto: string | null;
  tipoDocumento: string | null;
  estadoActual: string | null;
}

@Entity('documentacion')
export class Documentacion {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'numero' })
  numero: string;

  @Column({ name: 'fecha_pase', type: 'date', nullable: true })
  fechaPase: Date | null;

  @Column({ name: 'asunto', type: 'varchar', nullable: true })
  asunto: string | null;

  @Column({ name: 'archivo', type: 'varchar', nullable: true })
  archivo: string | null;

  @ManyToOne(() => TipoDocumento, (t) => t.documentaciones, { eager: true })
  @JoinColumn({ name: 'tipo_documento_id' })
  tipoDocumento: TipoDocumento;

  @OneToMany(() => DetalleRemito, (dr) => dr.documentacion)
  detallesRemito: DetalleRemito[];

  @OneToMany(() => CambioEstadoDocumentacion, (c) => c.documentacion, {
    cascade: true,
    eager: true,
  })
  cEstadosDocumento: CambioEstadoDocumentacion[];

  // ── Getters y consultas de dominio ─────────────────────────────────────

  getId(): number {
    return this.id;
  }

  getNumero(): string {
    return this.numero;
  }

  // 28.getAsunto()
  getAsunto(): string | null {
    return this.asunto;
  }

  getNombreTipoDocumento(): string | null {
    return this.tipoDocumento?.getNombre() ?? null;
  }

  getCambioEstadoActual(): CambioEstadoDocumentacion | null {
    if (!this.cEstadosDocumento?.length) return null;
    const activo = this.cEstadosDocumento.find((ce) => ce.sosUltimo());
    if (activo) return activo;
    return this.cEstadosDocumento.reduce((prev, curr) =>
      curr.getFechaHoraInicio() > prev.getFechaHoraInicio() ? curr : prev,
    );
  }

  getEstadoActualNombre(): string | null {
    return this.getCambioEstadoActual()?.getNombreEstado() ?? null;
  }

  obtenerInformacion(): InformacionDocumentacion {
    return {
      id: this.getId(),
      numero: this.getNumero(),
      asunto: this.getAsunto(),
      tipoDocumento: this.getNombreTipoDocumento(),
      estadoActual: this.getEstadoActualNombre(),
    };
  }

  // ── Transiciones de estado ─────────────────────────────────────────────

  // 59.crearCEDoc()
  crearCEDoc(
    estado: Estado,
    fechaHoraInicio: Date,
    empleado: Empleado,
  ): CambioEstadoDocumentacion {
    if (!this.cEstadosDocumento) {
      this.cEstadosDocumento = [];
    }

    const actual = this.getCambioEstadoActual();
    if (actual && actual.sosUltimo()) {
      actual.setFechaYHoraFin(fechaHoraInicio);
    }

    const nuevo = CambioEstadoDocumentacion.new(estado, fechaHoraInicio, this, empleado);
    this.cEstadosDocumento.push(nuevo);
    return nuevo;
  }

  // 56.aceptarDoc()
  aceptarDoc(estado: Estado, fechaHoraActual: Date, empleado: Empleado): void {
    this.crearCEDoc(estado, fechaHoraActual, empleado);
  }

  rechazarDoc(estado: Estado, fechaHoraActual: Date, empleado: Empleado): void {
    this.crearCEDoc(estado, fechaHoraActual, empleado);
  }

  registrarFaltante(estado: Estado, fechaHoraActual: Date, empleado: Empleado): void {
    this.crearCEDoc(estado, fechaHoraActual, empleado);
  }

  redirigirDocumentacion(estado: Estado, fechaHoraActual: Date, empleado: Empleado): void {
    this.crearCEDoc(estado, fechaHoraActual, empleado);
  }

  procesarRecepcion(
    opcion: string | undefined,
    estados: Estado[],
    fechaHoraActual: Date,
    empleado: Empleado,
  ): void {
    switch (opcion) {
      case 'rechazar': {
        const estado = estados.find(
          (e) => e.esAmbitoDocumentacion() && e.esRecibidaYRechazada(),
        );
        if (!estado) throw new Error('Estado RecibidaYRechazada no encontrado');
        this.rechazarDoc(estado, fechaHoraActual, empleado);
        break;
      }
      case 'faltante': {
        const estado = estados.find(
          (e) => e.esAmbitoDocumentacion() && e.esNoRecibida(),
        );
        if (!estado) throw new Error('Estado NoRecibida no encontrado');
        this.registrarFaltante(estado, fechaHoraActual, empleado);
        break;
      }
      case 'redirigir': {
        const estado = estados.find(
          (e) => e.esAmbitoDocumentacion() && e.esParaRedirigir(),
        );
        if (!estado) throw new Error('Estado ParaRedirigir no encontrado');
        this.redirigirDocumentacion(estado, fechaHoraActual, empleado);
        break;
      }
      default: {
        const estado = estados.find(
          (e) => e.esAmbitoDocumentacion() && e.esRecibidaYAceptada(),
        );
        if (!estado) throw new Error('Estado RecibidaYAceptada no encontrado');
        this.aceptarDoc(estado, fechaHoraActual, empleado);
      }
    }
  }
}
