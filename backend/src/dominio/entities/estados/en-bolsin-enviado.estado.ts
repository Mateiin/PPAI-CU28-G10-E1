import { ChildEntity } from 'typeorm';
import { AmbitoEstado, Estado } from '../estado.entity';
import { CambioEstadoBolsin } from '../cambio-estado-bolsin.entity';
import type { Bolsin } from '../bolsin.entity';
import type { Remito } from '../remito.entity';
import type { Documentacion } from '../documentacion.entity';
import type { Empleado } from '../empleado.entity';
import type { CambioEstadoDocumentacion } from '../cambio-estado-documentacion.entity';
import { RecibidoEnCMDestino } from './recibido-en-cm-destino.estado';
import { RecibidoYAceptado } from './recibido-y-aceptado.estado';
import { RecibidaYAceptada } from './recibida-y-aceptada.estado';
import { NoRecibida } from './no-recibida.estado';
import { RecibidaYRechazada } from './recibida-y-rechazada.estado';
import { ParaRedirigir } from './para-redirigir.estado';

/** Estados a los que puede pasar una documentación al recibirse el bolsín. */
type EstadoDocumentacionRecibida = RecibidaYAceptada | NoRecibida | RecibidaYRechazada | ParaRedirigir;

@ChildEntity('EnBolsinEnviado')
export class EnBolsinEnviado extends Estado {
  constructor(ambito: AmbitoEstado = AmbitoEstado.BOLSIN) {
    super();
    this.nombre = 'EnBolsinEnviado';
    this.descripcion = 'Enviado en bolsín';
    this.ambito = ambito;
  }

  static new(ambito: AmbitoEstado = AmbitoEstado.BOLSIN): EnBolsinEnviado {
    return new EnBolsinEnviado(ambito);
  }

  override esEnviado(): boolean {
    return true;
  }

  // ── Contexto Bolsín ────────────────────────────────────────────────────

  crearEstadoBolsin(): RecibidoEnCMDestino {
    return RecibidoEnCMDestino.new();
  }

  crearCEBolsin(
    empleadoLogueado: Empleado,
    fechaHoraInicio: Date,
    estado: Estado,
    bolsin: Bolsin,
  ): CambioEstadoBolsin {
    return CambioEstadoBolsin.new(estado, fechaHoraInicio, bolsin, empleadoLogueado);
  }

  override registrarRecepcion(
    empleadoLogueado: Empleado,
    bolsin: Bolsin,
    fechaHoraActual: Date,
    cambioEstadoActual: CambioEstadoBolsin[],
  ): void {
    const nuevoEstado = this.crearEstadoBolsin();

    this.cerrarCambioEstadoActual(cambioEstadoActual, fechaHoraActual);

    const nuevoCambioEstado = this.crearCEBolsin(
      empleadoLogueado,
      fechaHoraActual,
      nuevoEstado,
      bolsin,
    );

    bolsin.setEstado(nuevoEstado);
    bolsin.setCambioEstado(nuevoCambioEstado);
  }

  // ── Contexto Remito ────────────────────────────────────────────────────

  crearEstadoRemito(): RecibidoYAceptado {
    return RecibidoYAceptado.new();
  }

  override recibirRemito(remito: Remito): void {
    const nuevoEstado = this.crearEstadoRemito();
    remito.setEstado(nuevoEstado);
  }

  // ── Contexto Documentación (Flujo principal + 3 alternativos) ──────────

  /**
   * Pasos comunes a las 4 transiciones de la documentación: el nuevo estado crea su
   * CambioEstadoDocumentacion (cerrando el actual) y la documentación queda con
   * el nuevo estado y el nuevo cambio de estado.
   */
  private transicionarDocumentacion(
    nuevoEstado: EstadoDocumentacionRecibida,
    empleadoLogueado: Empleado,
    fechaHoraActual: Date,
    cambioEstadoActual: CambioEstadoDocumentacion[],
    documentacion: Documentacion,
  ): void {
    const nuevoCambioEstado = nuevoEstado.crearCEDocumentacion(
      empleadoLogueado,
      fechaHoraActual,
      cambioEstadoActual,
      documentacion,
    );
    documentacion.setEstado(nuevoEstado);
    documentacion.setCambioEstado(nuevoCambioEstado);
  }

  crearEstadoRecibidaYAceptada(): RecibidaYAceptada {
    return RecibidaYAceptada.new();
  }

  override aceptarDoc(
    empleadoLogueado: Empleado,
    fechaHoraActual: Date,
    cambioEstadoActual: CambioEstadoDocumentacion[],
    documentacion: Documentacion,
  ): void {
    this.transicionarDocumentacion(
      this.crearEstadoRecibidaYAceptada(),
      empleadoLogueado,
      fechaHoraActual,
      cambioEstadoActual,
      documentacion,
    );
  }

  crearEstadoNoRecibida(): NoRecibida {
    return NoRecibida.new();
  }

  override registrarFaltante(
    empleadoLogueado: Empleado,
    fechaHoraActual: Date,
    cambioEstadoActual: CambioEstadoDocumentacion[],
    documentacion: Documentacion,
  ): void {
    this.transicionarDocumentacion(
      this.crearEstadoNoRecibida(),
      empleadoLogueado,
      fechaHoraActual,
      cambioEstadoActual,
      documentacion,
    );
  }

  crearEstadoRecibidaYRechazada(): RecibidaYRechazada {
    return RecibidaYRechazada.new();
  }

  override rechazarDoc(
    empleadoLogueado: Empleado,
    fechaHoraActual: Date,
    cambioEstadoActual: CambioEstadoDocumentacion[],
    documentacion: Documentacion,
  ): void {
    this.transicionarDocumentacion(
      this.crearEstadoRecibidaYRechazada(),
      empleadoLogueado,
      fechaHoraActual,
      cambioEstadoActual,
      documentacion,
    );
  }

  crearEstadoParaRedirigir(): ParaRedirigir {
    return ParaRedirigir.new();
  }

  override redirigirDocumentacion(
    empleadoLogueado: Empleado,
    fechaHoraActual: Date,
    cambioEstadoActual: CambioEstadoDocumentacion[],
    documentacion: Documentacion,
  ): void {
    this.transicionarDocumentacion(
      this.crearEstadoParaRedirigir(),
      empleadoLogueado,
      fechaHoraActual,
      cambioEstadoActual,
      documentacion,
    );
  }
}
