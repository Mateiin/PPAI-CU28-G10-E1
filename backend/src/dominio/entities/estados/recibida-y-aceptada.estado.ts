import { ChildEntity } from 'typeorm';
import { AmbitoEstado, Estado } from '../estado.entity';
import { CambioEstadoDocumentacion } from '../cambio-estado-documentacion.entity';
import type { Documentacion } from '../documentacion.entity';
import type { Empleado } from '../empleado.entity';

@ChildEntity('RecibidaYAceptada')
export class RecibidaYAceptada extends Estado {
  constructor() {
    super();
    this.nombre = 'RecibidaYAceptada';
    this.descripcion = 'Documentación recibida y aceptada';
    this.ambito = AmbitoEstado.DOCUMENTACION;
  }

  static new(): RecibidaYAceptada {
    return new RecibidaYAceptada();
  }

  override esRecibidaYAceptada(): boolean {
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
