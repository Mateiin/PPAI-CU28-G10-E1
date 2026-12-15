import { Injectable, NotFoundException, Scope } from '@nestjs/common';

import { Bolsin } from '../dominio/entities/bolsin.entity';
import { Empleado } from '../dominio/entities/empleado.entity';
import { ComisionMedica } from '../dominio/entities/comision-medica.entity';
import { InformacionRemito } from '../dominio/entities/remito.entity';
import { RecepcionBolsinRepository } from '../persistencia/repositories/recepcion-bolsin.repository';

export interface OpcionRecepcionComando {
  documentacionId: number;
  opcion: 'aceptar' | 'rechazar' | 'faltante' | 'redirigir';
}

export interface SolicitudRecepcionBolsin {
  usuarioId: number;
  bolsinId: number;
  opciones: OpcionRecepcionComando[];
}

export interface BolsinesARecepcionarResultado {
  cmUsuario: ComisionMedica | null;
  bolsines: Bolsin[];
}

@Injectable({ scope: Scope.REQUEST })
export class GestorRegRecepBolsin {
  private empleadoLogueado: Empleado | null = null;
  private cmDestinoEmpleado: ComisionMedica | null = null;
  private listaBolsinesEnviados: Bolsin[] = [];
  private bolsinSeleccionado: Bolsin | null = null;
  private fechaHoraActual: Date | null = null;
  private confirmacionDeSeleccion: boolean | null = null;
  private opcionesSeleccionadas: Map<number, string> = new Map();

  constructor(private readonly repositorio: RecepcionBolsinRepository) {}

  // ── Paso 4 ─────────────────────────────────────────────────────────────

  async buscarEmpleadoLogueado(usuarioId: number): Promise<Empleado> {
    const sesiones = await this.repositorio.buscarSesionesPorUsuario(usuarioId);
    const sesion = sesiones.find((s) => s.esActiva());
    if (!sesion) throw new NotFoundException('No hay sesión activa');
    const usuario = sesion.buscarUsuarioLogueado();
    if (!usuario) throw new NotFoundException('No hay usuario en la sesión');
    this.empleadoLogueado = usuario.obtenerEmpleado();
    return this.empleadoLogueado;
  }

  // ── Paso 7 ─────────────────────────────────────────────────────────────

  buscarCMDelUsuario(): ComisionMedica | null {
    this.cmDestinoEmpleado = this.empleadoLogueado?.getCM() ?? null;
    return this.cmDestinoEmpleado;
  }

  // ── Paso 11 ────────────────────────────────────────────────────────────

  async obtenerBolsinesEnEstadoEnviado(): Promise<Bolsin[]> {
    if (!this.cmDestinoEmpleado) {
      this.listaBolsinesEnviados = [];
      return this.listaBolsinesEnviados;
    }
    const todos = await this.repositorio.buscarTodosBolsines();
    this.listaBolsinesEnviados = todos.filter(
      (b) => b.sosEnviado() && b.esTuCMDestino(this.cmDestinoEmpleado!),
    );
    return this.listaBolsinesEnviados;
  }

  // ── Paso 20 ────────────────────────────────────────────────────────────

  listarBolsines(): Bolsin[] {
    return this.listaBolsinesEnviados;
  }

  // ── Paso 23 ────────────────────────────────────────────────────────────

  tomarBolsinSeleccionado(bolsinId: number): void {
    const encontrado = this.listaBolsinesEnviados.find((b) => b.sosBolsin(bolsinId));
    if (!encontrado) throw new NotFoundException(`Bolsín ${bolsinId} no está en la lista`);
    this.bolsinSeleccionado = encontrado;
  }

  // ── Paso 24 ────────────────────────────────────────────────────────────

  obtenerInformacionRemito(): InformacionRemito[] {
    if (!this.bolsinSeleccionado) throw new NotFoundException('No hay bolsín seleccionado');
    return this.bolsinSeleccionado.obtenerInformacionRemito();
  }

  // ── Paso 34 ────────────────────────────────────────────────────────────

  tomarOpcionDeRecepcionSeleccionada(opciones: OpcionRecepcionComando[]): Map<number, string> {
    this.opcionesSeleccionadas = new Map(
      opciones.map((item) => [item.documentacionId, item.opcion]),
    );
    return this.opcionesSeleccionadas;
  }

  // ── Paso 36 ────────────────────────────────────────────────────────────

  tomarConfDeSelec(opciones: OpcionRecepcionComando[]): boolean {
    this.confirmacionDeSeleccion = opciones.length > 0;
    if (!this.confirmacionDeSeleccion) {
      throw new NotFoundException('No se confirmó la recepción del bolsín');
    }
    return this.confirmacionDeSeleccion;
  }

  // ── Método de enganche (Patrón State) ──────────────────────────────────

  obtenerFechaHoraActual(): Date {
    return new Date();
  }

  async registrarRecepcionDeBolsin(solicitud: SolicitudRecepcionBolsin): Promise<Bolsin> {
    await this.buscarEmpleadoLogueado(solicitud.usuarioId);
    this.buscarCMDelUsuario();
    await this.obtenerBolsinesEnEstadoEnviado();
    this.tomarBolsinSeleccionado(solicitud.bolsinId);
    this.tomarOpcionDeRecepcionSeleccionada(solicitud.opciones);
    this.tomarConfDeSelec(solicitud.opciones);

    const bolsin = this.bolsinSeleccionado!;
    const empleado = this.empleadoLogueado!;
    this.fechaHoraActual = this.obtenerFechaHoraActual();

    // Patrón State: el bolsín, sus remitos y documentaciones delegan a su Estado actual
    bolsin.registrarRecepcion(empleado, this.fechaHoraActual);
    const docsActualizadas = bolsin.recibirRemitos(
      empleado,
      this.fechaHoraActual,
      this.opcionesSeleccionadas,
    );

    await this.repositorio.guardarRecepcion(bolsin, bolsin.getRemitos(), docsActualizadas);

    this.llamarCUNotificarRecepcionBolsin();
    return this.finCU(bolsin);
  }

  // ── Paso 61 ────────────────────────────────────────────────────────────

  llamarCUNotificarRecepcionBolsin(): void {
    // Extensión a CU de notificación (fuera del alcance del CU28)
  }

  // ── Paso 63 ────────────────────────────────────────────────────────────

  private finCU(bolsin: Bolsin): Bolsin {
    return bolsin;
  }

  // ── Consulta inicial de bolsines pendientes ────────────────────────────

  async getBolsinesARecepcionar(usuarioId: number): Promise<BolsinesARecepcionarResultado> {
    await this.buscarEmpleadoLogueado(usuarioId);
    this.buscarCMDelUsuario();
    await this.obtenerBolsinesEnEstadoEnviado();
    return {
      cmUsuario: this.cmDestinoEmpleado,
      bolsines: this.listarBolsines(),
    };
  }
}
