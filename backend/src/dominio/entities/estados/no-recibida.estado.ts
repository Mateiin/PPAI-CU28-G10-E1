import { ChildEntity } from 'typeorm';
import { AmbitoEstado, Estado } from '../estado.entity';
import { CambioEstadoDocumentacion } from '../cambio-estado-documentacion.entity';
import type { Documentacion } from '../documentacion.entity';
import type { Empleado } from '../empleado.entity';

@ChildEntity('NoRecibida')
export class NoRecibida extends Estado {
  constructor() {
    super();
    this.nombre = 'NoRecibida';
    this.descripcion = 'Documentación no recibida (faltante)';
    this.ambito = AmbitoEstado.DOCUMENTACION;
  }

  static new(): NoRecibida {
    return new NoRecibida();
  }

  override esNoRecibida(): boolean {
    return true;
  }

  crearCEDocumentacion(
    empleadoLogueado: Empleado,
    fechaHoraActual: Date,
    cambiosEstado: CambioEstadoDocumentacion[],
    documentacion: Documentacion,
  ): CambioEstadoDocumentacion {
    for (const cambioEstado of cambiosEstado) {
      if (cambioEstado.sosUltimo()) {
        cambioEstado.setFechaYHoraFin(fechaHoraActual);
        break;
      }
    }
    return CambioEstadoDocumentacion.new(this, fechaHoraActual, documentacion, empleadoLogueado);
  }
}
