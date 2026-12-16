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

export class InformacionDocumentacion {
  constructor(
    readonly id: number,
    readonly numero: string,
    readonly asunto: string | null,
    readonly tipoDocumento: string | null,
    readonly estadoActual: string | null,
  ) {}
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

  @ManyToOne('TipoDocumento', 'documentaciones', { eager: true })
  @JoinColumn({ name: 'tipo_documento_id' })
  tipoDocumento: TipoDocumento;

  @ManyToOne('Estado', { nullable: true, eager: true, cascade: ['insert'] })
  @JoinColumn({ name: 'estado_actual_id' })
  estadoActual: Estado | null;

  @OneToMany('DetalleRemito', 'documentacion')
  detallesRemito: DetalleRemito[];

  @OneToMany('CambioEstadoDocumentacion', 'documentacion', {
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
    for (const cambioEstado of this.cEstadosDocumento) {
      if (cambioEstado.sosUltimo()) return cambioEstado;
    }
    let masReciente = this.cEstadosDocumento[0];
    for (let i = 1; i < this.cEstadosDocumento.length; i++) {
      const candidato = this.cEstadosDocumento[i];
      if (candidato.getFechaHoraInicio() > masReciente.getFechaHoraInicio()) {
        masReciente = candidato;
      }
    }
    return masReciente;
  }

  getEstadoActual(): Estado | null {
    return this.estadoActual ?? this.getCambioEstadoActual()?.getEstado() ?? null;
  }

  getEstadoActualNombre(): string | null {
    return this.getEstadoActual()?.getNombre() ?? null;
  }

  obtenerInformacion(): InformacionDocumentacion {
    return new InformacionDocumentacion(
      this.getId(),
      this.getNumero(),
      this.getAsunto(),
      this.getNombreTipoDocumento(),
      this.getEstadoActualNombre(),
    );
  }

  // ── Patrón State (Contexto Documentación) ──────────────────────────────

  setEstado(estado: Estado): void {
    this.estadoActual = estado;
  }

  setCambioEstado(cambioEstado: CambioEstadoDocumentacion): void {
    if (!this.cEstadosDocumento) {
      this.cEstadosDocumento = [];
    }
    this.cEstadosDocumento.push(cambioEstado);
  }

  private obtenerEstadoActualObligatorio(): Estado {
    const estado = this.getEstadoActual();
    if (!estado) {
      throw new Error(`La documentación ${this.numero} no tiene un estado actual asignado`);
    }
    return estado;
  }

  aceptarDoc(empleadoLogueado: Empleado, fechaHoraActual: Date): void {
    this.obtenerEstadoActualObligatorio().aceptarDoc(
      empleadoLogueado,
      fechaHoraActual,
      this.cEstadosDocumento ?? [],
      this,
    );
  }

  registrarFaltante(empleadoLogueado: Empleado, fechaHoraActual: Date): void {
    this.obtenerEstadoActualObligatorio().registrarFaltante(
      empleadoLogueado,
      fechaHoraActual,
      this.cEstadosDocumento ?? [],
      this,
    );
  }

  rechazarDoc(empleadoLogueado: Empleado, fechaHoraActual: Date): void {
    this.obtenerEstadoActualObligatorio().rechazarDoc(
      empleadoLogueado,
      fechaHoraActual,
      this.cEstadosDocumento ?? [],
      this,
    );
  }

  redirigirDocumentacion(empleadoLogueado: Empleado, fechaHoraActual: Date): void {
    this.obtenerEstadoActualObligatorio().redirigirDocumentacion(
      empleadoLogueado,
      fechaHoraActual,
      this.cEstadosDocumento ?? [],
      this,
    );
  }
}
