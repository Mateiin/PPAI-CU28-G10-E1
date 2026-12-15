import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Remito } from './remito.entity';
import { Documentacion, InformacionDocumentacion } from './documentacion.entity';
import { Empleado } from './empleado.entity';

@Entity('detalle_remito')
export class DetalleRemito {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'nombre', type: 'varchar' })
  nombre: string;

  @ManyToOne(() => Remito, (r) => r.detallesRemito)
  @JoinColumn({ name: 'remito_id' })
  remito: Remito;

  @ManyToOne(() => Documentacion, (d) => d.detallesRemito, { eager: true })
  @JoinColumn({ name: 'documentacion_id' })
  documentacion: Documentacion;

  getId(): number {
    return this.id;
  }

  getNombre(): string {
    return this.nombre;
  }

  // 27.getDocumentacion()
  getDocumentacion(): Documentacion {
    return this.documentacion;
  }

  obtenerInformacionDocumentacion(): InformacionDocumentacion {
    return this.documentacion.obtenerInformacion();
  }

  actualizarEstadoDoc(
    empleadoLogueado: Empleado,
    fechaHoraActual: Date,
    opcionesPorDoc: Map<number, string>,
  ): Documentacion {
    const opcion = opcionesPorDoc.get(this.documentacion.getId());
    switch (opcion) {
      case 'faltante':
        this.documentacion.registrarFaltante(empleadoLogueado, fechaHoraActual);
        break;
      case 'rechazar':
        this.documentacion.rechazarDoc(empleadoLogueado, fechaHoraActual);
        break;
      case 'redirigir':
        this.documentacion.redirigirDocumentacion(empleadoLogueado, fechaHoraActual);
        break;
      default:
        this.documentacion.aceptarDoc(empleadoLogueado, fechaHoraActual);
        break;
    }
    return this.documentacion;
  }
}
