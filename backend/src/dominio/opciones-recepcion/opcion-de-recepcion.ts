import type { Documentacion } from '../entities/documentacion.entity';
import type { Empleado } from '../entities/empleado.entity';

/**
 * Opción de recepción elegida por el Encargado de Bolsines para una documentación
 * en los flujos alternativos del CU28. Cada subclase sabe qué transición de estado
 * le pide a la documentación (polimorfismo en lugar de un `switch` sobre strings).
 *
 * El flujo principal (aceptar) no usa esta jerarquía: DetalleRemito invoca
 * directamente a Documentacion.aceptarDoc, tal como en el diagrama de secuencia.
 */
export abstract class OpcionDeRecepcion {
  abstract aplicarA(
    documentacion: Documentacion,
    empleadoLogueado: Empleado,
    fechaHoraActual: Date,
  ): void;
}

export class OpcionFaltante extends OpcionDeRecepcion {
  aplicarA(
    documentacion: Documentacion,
    empleadoLogueado: Empleado,
    fechaHoraActual: Date,
  ): void {
    documentacion.registrarFaltante(empleadoLogueado, fechaHoraActual);
  }
}

export class OpcionRechazar extends OpcionDeRecepcion {
  aplicarA(
    documentacion: Documentacion,
    empleadoLogueado: Empleado,
    fechaHoraActual: Date,
  ): void {
    documentacion.rechazarDoc(empleadoLogueado, fechaHoraActual);
  }
}

export class OpcionRedirigir extends OpcionDeRecepcion {
  aplicarA(
    documentacion: Documentacion,
    empleadoLogueado: Empleado,
    fechaHoraActual: Date,
  ): void {
    documentacion.redirigirDocumentacion(empleadoLogueado, fechaHoraActual);
  }
}
