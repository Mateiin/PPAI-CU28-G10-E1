import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Remito } from './remito.entity';
import { Documentacion, InformacionDocumentacion } from './documentacion.entity';
import { Estado } from './estado.entity';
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

  // 55.actualizarEstadoDoc()
  actualizarEstadoDoc(
    opcionesPorDoc: Map<number, string>,
    estados: Estado[],
    fechaHoraActual: Date,
    empleado: Empleado,
  ): Documentacion {
    const opcion = opcionesPorDoc.get(this.documentacion.getId());
    this.documentacion.procesarRecepcion(opcion, estados, fechaHoraActual, empleado);
    return this.documentacion;
  }
}
