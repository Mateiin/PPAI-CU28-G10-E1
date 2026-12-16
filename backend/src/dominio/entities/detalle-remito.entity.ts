import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Remito } from './remito.entity';
import { Documentacion, InformacionDocumentacion } from './documentacion.entity';
import { Empleado } from './empleado.entity';
import type { OpcionDeRecepcion } from '../opciones-recepcion/opcion-de-recepcion';

@Entity('detalle_remito')
export class DetalleRemito {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'nombre', type: 'varchar' })
  nombre: string;

  @ManyToOne('Remito', 'detallesRemito')
  @JoinColumn({ name: 'remito_id' })
  remito: Remito;

  @ManyToOne('Documentacion', 'detallesRemito', { eager: true })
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
    opcionesPorDoc: Map<number, OpcionDeRecepcion>,
  ): Documentacion {
    const opcion = opcionesPorDoc.get(this.documentacion.getId());
    if (opcion === undefined) {
      // Flujo principal: sin opción alternativa elegida, la documentación se acepta.
      this.documentacion.aceptarDoc(empleadoLogueado, fechaHoraActual);
    } else {
      opcion.aplicarA(this.documentacion, empleadoLogueado, fechaHoraActual);
    }
    return this.documentacion;
  }
}
