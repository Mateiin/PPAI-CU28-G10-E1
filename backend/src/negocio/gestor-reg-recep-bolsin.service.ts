import {
  BadRequestException,
  Injectable,
  NotFoundException,
  Scope,
} from '@nestjs/common';

import { Bolsin } from '../dominio/entities/bolsin.entity';
import { Sesion } from '../dominio/entities/sesion.entity';
import { Empleado } from '../dominio/entities/empleado.entity';
import { ComisionMedica } from '../dominio/entities/comision-medica.entity';
import { InformacionRemito } from '../dominio/entities/remito.entity';
import { OpcionDeRecepcion } from '../dominio/opciones-recepcion/opcion-de-recepcion';
import { CatalogoOpcionesDeRecepcion } from '../dominio/opciones-recepcion/catalogo-opciones-de-recepcion';
import { RecepcionBolsinRepository } from '../persistencia/repositories/recepcion-bolsin.repository';

export class OpcionRecepcionComando {
  constructor(
    readonly documentacionId: number,
    readonly opcion: string,
  ) {}
}

export class SolicitudRecepcionBolsin {
  constructor(
    readonly usuarioId: number,
    readonly bolsinId: number,
    readonly opciones: OpcionRecepcionComando[],
  ) {}
}

export class BolsinesARecepcionarResultado {
  constructor(
    readonly cmUsuario: ComisionMedica | null,
    readonly bolsines: Bolsin[],
  ) {}
}

@Injectable({ scope: Scope.REQUEST })
export class GestorRegRecepBolsin {
  private empleadoLogueado: Empleado | null = null;
  private cmDestinoEmpleado: ComisionMedica | null = null;
  private listaBolsinesEnviados: Bolsin[] = [];
  private bolsinSeleccionado: Bolsin | null = null;
  private fechaHoraActual: Date | null = null;
  private confirmacionDeSeleccion: boolean | null = null;
  private opcionesSeleccionadas: Map<number, OpcionDeRecepcion> = new Map();

  constructor(private readonly repositorio: RecepcionBolsinRepository) {}

  // ── Paso 4 ─────────────────────────────────────────────────────────────

  async buscarEmpleadoLogueado(usuarioId: number): Promise<Empleado> {
    const sesiones = await this.repositorio.buscarSesionesPorUsuario(usuarioId);
    let sesion: Sesion | null = null;
    for (const candidata of sesiones) {
      if (candidata.esActiva()) {
        sesion = candidata;
        break;
      }
    }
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
    const enviados: Bolsin[] = [];
    for (const bolsin of todos) {
      if (bolsin.sosEnviado() && bolsin.esTuCMDestino(this.cmDestinoEmpleado)) {
        enviados.push(bolsin);
      }
    }
    this.listaBolsinesEnviados = enviados;
    return this.listaBolsinesEnviados;
  }

  // ── Paso 20 ────────────────────────────────────────────────────────────

  listarBolsines(): Bolsin[] {
    return this.listaBolsinesEnviados;
  }

  // ── Paso 23 ────────────────────────────────────────────────────────────

  tomarBolsinSeleccionado(bolsinId: number): void {
    let encontrado: Bolsin | null = null;
    for (const bolsin of this.listaBolsinesEnviados) {
      if (bolsin.sosBolsin(bolsinId)) {
        encontrado = bolsin;
        break;
      }
    }
    if (!encontrado) throw new NotFoundException(`Bolsín ${bolsinId} no está en la lista`);
    this.bolsinSeleccionado = encontrado;
  }

  // ── Paso 24 ────────────────────────────────────────────────────────────

  obtenerInformacionRemito(): InformacionRemito[] {
    if (!this.bolsinSeleccionado) throw new NotFoundException('No hay bolsín seleccionado');
    return this.bolsinSeleccionado.obtenerInformacionRemito();
  }

  // ── Paso 34 ────────────────────────────────────────────────────────────

  tomarOpcionDeRecepcionSeleccionada(
    opciones: OpcionRecepcionComando[],
  ): Map<number, OpcionDeRecepcion> {
    const catalogo = CatalogoOpcionesDeRecepcion.obtener();
    const seleccionadas = new Map<number, OpcionDeRecepcion>();
    for (const item of opciones) {
      const opcion = catalogo.buscar(item.opcion);
      if (opcion === null) {
        // 'aceptar' (flujo principal) o valor desconocido: sin opción alternativa
        seleccionadas.delete(item.documentacionId);
      } else {
        seleccionadas.set(item.documentacionId, opcion);
      }
    }
    this.opcionesSeleccionadas = seleccionadas;
    return this.opcionesSeleccionadas;
  }

  // ── Paso 36 ────────────────────────────────────────────────────────────

  tomarConfDeSelec(opciones: OpcionRecepcionComando[]): boolean {
    this.confirmacionDeSeleccion = opciones.length > 0;
    if (!this.confirmacionDeSeleccion) {
      throw new BadRequestException('No se confirmó la recepción del bolsín');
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
    return new BolsinesARecepcionarResultado(this.cmDestinoEmpleado, this.listarBolsines());
  }
}
