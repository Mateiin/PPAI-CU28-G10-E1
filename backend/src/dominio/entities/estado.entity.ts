import { Entity, PrimaryGeneratedColumn, Column, TableInheritance } from 'typeorm';
import type { Bolsin } from './bolsin.entity';
import type { Remito } from './remito.entity';
import type { Documentacion } from './documentacion.entity';
import type { Empleado } from './empleado.entity';
import type { CambioEstadoBolsin } from './cambio-estado-bolsin.entity';
import type { CambioEstadoDocumentacion } from './cambio-estado-documentacion.entity';

/** Lo que tienen en común CambioEstadoBolsin y CambioEstadoDocumentacion para cerrarse. */
export interface CambioEstadoCerrable {
  sosUltimo(): boolean;
  setFechaHoraFin(fecha: Date): void;
}

export enum AmbitoEstado {
  BOLSIN = 'Bolsin',
  REMITO = 'Remito',
  DOCUMENTACION = 'Documentacion',
}

@Entity('estado')
@TableInheritance({ column: { type: 'varchar', name: 'tipo_estado' } })
export abstract class Estado {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'nombre' })
  nombre: string;

  @Column({ name: 'descripcion', type: 'varchar', nullable: true })
  descripcion: string;

  @Column({ name: 'ambito', type: 'varchar' })
  ambito: AmbitoEstado;

  // ── Getters ────────────────────────────────────────────────────────────

  getId(): number {
    return this.id;
  }

  getNombre(): string {
    return this.nombre;
  }

  getDescripcion(): string {
    return this.descripcion;
  }

  getAmbito(): AmbitoEstado {
    return this.ambito;
  }

  // ── Predicados de estado (sobrescritos por las subclases concretas) ────

  esEnviado(): boolean {
    return false;
  }

  esRecibidoEnCMDestino(): boolean {
    return false;
  }

  esRecibidoYAceptado(): boolean {
    return false;
  }

  esRecibidaYAceptada(): boolean {
    return false;
  }

  esNoRecibida(): boolean {
    return false;
  }

  esRecibidaYRechazada(): boolean {
    return false;
  }

  esParaRedirigir(): boolean {
    return false;
  }

  esAmbitoBolsin(): boolean {
    return this.ambito === AmbitoEstado.BOLSIN;
  }

  esAmbitoRemito(): boolean {
    return this.ambito === AmbitoEstado.REMITO;
  }

  esAmbitoDocumentacion(): boolean {
    return this.ambito === AmbitoEstado.DOCUMENTACION;
  }

  // ── Métodos de la Máquina de Estados (lanzan excepción si no aplica) ───

  /**
   * Busca el cambio de estado actual (sosUltimo) y lo cierra con la fecha dada
   * (setFechaHoraFin). Lo usan todos los estados que crean un nuevo cambio de estado.
   */
  protected cerrarCambioEstadoActual(
    cambiosEstado: CambioEstadoCerrable[],
    fechaHoraActual: Date,
  ): void {
    for (const cambioEstado of cambiosEstado) {
      if (cambioEstado.sosUltimo()) {
        cambioEstado.setFechaHoraFin(fechaHoraActual);
        break;
      }
    }
  }

  protected transicionNoPermitida(operacion: string): never {
    throw new Error(
      `Operación '${operacion}' no permitida desde el estado '${this.nombre}'`,
    );
  }

  // Contexto Bolsín
  registrarRecepcion(
    _empleadoLogueado: Empleado,
    _bolsin: Bolsin,
    _fechaHoraActual: Date,
    _cambioEstadoActual: CambioEstadoBolsin[],
  ): void {
    this.transicionNoPermitida('registrarRecepcion');
  }

  // Contexto Remito
  recibirRemito(_remito: Remito): void {
    this.transicionNoPermitida('recibirRemito');
  }

  // Contexto Documentación — transiciones de recepción (CU28)
  aceptarDoc(
    _empleadoLogueado: Empleado,
    _fechaHoraActual: Date,
    _cambioEstadoActual: CambioEstadoDocumentacion[],
    _documentacion: Documentacion,
  ): void {
    this.transicionNoPermitida('aceptarDoc');
  }

  rechazarDoc(
    _empleadoLogueado: Empleado,
    _fechaHoraActual: Date,
    _cambioEstadoActual: CambioEstadoDocumentacion[],
    _documentacion: Documentacion,
  ): void {
    this.transicionNoPermitida('rechazarDoc');
  }

  registrarFaltante(
    _empleadoLogueado: Empleado,
    _fechaHoraActual: Date,
    _cambioEstadoActual: CambioEstadoDocumentacion[],
    _documentacion: Documentacion,
  ): void {
    this.transicionNoPermitida('registrarFaltante');
  }

  redirigirDocumentacion(
    _empleadoLogueado: Empleado,
    _fechaHoraActual: Date,
    _cambioEstadoActual: CambioEstadoDocumentacion[],
    _documentacion: Documentacion,
  ): void {
    this.transicionNoPermitida('redirigirDocumentacion');
  }

  // Otros métodos de las máquinas de estados (fuera del alcance del CU28)
  registrarDocumentacion(): void {
    this.transicionNoPermitida('registrarDocumentacion');
  }

  incluirDocEnRemito(): void {
    this.transicionNoPermitida('incluirDocEnRemito');
  }

  agregarDocumentacion(): void {
    this.transicionNoPermitida('agregarDocumentacion');
  }

  cancelarRemito(): void {
    this.transicionNoPermitida('cancelarRemito');
  }

  quitarDocumentacion(): void {
    this.transicionNoPermitida('quitarDocumentacion');
  }

  quitarRemitos(): void {
    this.transicionNoPermitida('quitarRemitos');
  }

  registrarRemitos(): void {
    this.transicionNoPermitida('registrarRemitos');
  }

  agregarRemitos(): void {
    this.transicionNoPermitida('agregarRemitos');
  }

  reenviarDoc(): void {
    this.transicionNoPermitida('reenviarDoc');
  }

  darDeBajaDoc(): void {
    this.transicionNoPermitida('darDeBajaDoc');
  }
}
