import { Injectable, NotFoundException, Scope } from '@nestjs/common';

import { Bolsin } from '../entities/bolsin.entity';
import { Estado } from '../entities/estado.entity';
import { Empleado } from '../entities/empleado.entity';
import { ComisionMedica } from '../entities/comision-medica.entity';
import { RepositoriosCU28 } from '../repository/repositorios-cu28.service';
import { RecepcionarBolsinDto } from '../dto/recepcionar-bolsin.dto';
import { BolsinResponseDto, BolsinesListaResponseDto, ResultadoRecepcionDto } from '../dto/bolsin-response.dto';

@Injectable({ scope: Scope.REQUEST })
export class GestorRegRecepBolsin {
  private empleadoLogueado: Empleado;
  private cmDestinoEmpleado: ComisionMedica | null = null;
  private listaBolsinesEnviados: Bolsin[] = [];
  private bolsinSeleccionado: Bolsin | null = null;
  private estadoRecibidoEnCMDestino: Estado | null = null;
  private estadoRecibidoYAceptado: Estado | null = null;
  private fechaHoraActual: Date | null = null;
  private confirmacionDeSeleccion: boolean | null = null;

  constructor(private readonly repos: RepositoriosCU28) {}

  // ── Paso 4 ─────────────────────────────────────────────────────────────

  async buscarEmpleadoLogueado(usuarioId: number): Promise<Empleado> {
    const sesiones = await this.repos.buscarSesionesPorUsuario(usuarioId);
    const sesion = sesiones.find(s => s.fechaHoraFin === null);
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
    const todos = await this.repos.buscarTodosBolsines();
    this.listaBolsinesEnviados = todos.filter(
      b => b.sosEnviado() && b.esTuCMDestino(this.cmDestinoEmpleado!),
    );
    return this.listaBolsinesEnviados;
  }

  // ── Paso 20 ────────────────────────────────────────────────────────────

  listarBolsines(): BolsinResponseDto[] {
    return this.listaBolsinesEnviados.map(b => b.obtenerDatosLista());
  }

  // ── Paso 23 ────────────────────────────────────────────────────────────

  tomarBolsinSeleccionado(bolsinId: number): void {
    const encontrado = this.listaBolsinesEnviados.find(b => b.id === bolsinId);
    if (!encontrado) throw new NotFoundException(`Bolsín ${bolsinId} no está en la lista`);
    this.bolsinSeleccionado = encontrado;
  }

  // ── Paso 24 ────────────────────────────────────────────────────────────

  obtenerInformacionRemito(): object {
    if (!this.bolsinSeleccionado) throw new NotFoundException('No hay bolsín seleccionado');
    return this.bolsinSeleccionado.obtenerInformacionRemito();
  }

  // ── Paso 34 ────────────────────────────────────────────────────────────

  tomarOpcionDeRecepcionSeleccionada(dto: RecepcionarBolsinDto, docId: number) {
    return dto.opciones.find(o => o.documentacionId === docId) ?? null;
  }

  // ── Paso 36 ────────────────────────────────────────────────────────────

  tomarConfDeSelec(dto: RecepcionarBolsinDto): boolean {
    this.confirmacionDeSeleccion = dto.opciones.length > 0;
    if (!this.confirmacionDeSeleccion) {
      throw new NotFoundException('No se confirmó la recepción del bolsín');
    }
    return this.confirmacionDeSeleccion;
  }

  // ── Pasos 38-41 ────────────────────────────────────────────────────────

  async buscarEstadoRecibidoEnCMD(estados: Estado[]): Promise<Estado | null> {
    this.estadoRecibidoEnCMDestino =
      estados.find(e => e.esAmbitoBolsin() && e.esRecibidoEnCMDestino()) ?? null;
    return this.estadoRecibidoEnCMDestino;
  }

  // ── Pasos 42-44 ────────────────────────────────────────────────────────

  async buscarEstadoRecibidoYAceptado(estados: Estado[]): Promise<Estado | null> {
    this.estadoRecibidoYAceptado =
      estados.find(e => e.esAmbitoRemito() && e.esRecibidoYAceptado()) ?? null;
    return this.estadoRecibidoYAceptado;
  }

  // ── Paso 47 ────────────────────────────────────────────────────────────

  obtenerFechaHoraActual(): Date {
    return new Date();
  }

  // ── Paso 37: orquestador principal ─────────────────────────────────────

  async registrarRecepcionDeBolsin(dto: RecepcionarBolsinDto): Promise<ResultadoRecepcionDto> {
    await this.buscarEmpleadoLogueado(dto.usuarioId);
    this.buscarCMDelUsuario();
    await this.obtenerBolsinesEnEstadoEnviado();
    this.tomarBolsinSeleccionado(dto.bolsinId);
    this.tomarConfDeSelec(dto);

    const todosLosEstados = await this.repos.buscarTodosEstados();
    await this.buscarEstadoRecibidoEnCMD(todosLosEstados);
    await this.buscarEstadoRecibidoYAceptado(todosLosEstados);

    const bolsin = this.bolsinSeleccionado!;
    this.fechaHoraActual = this.obtenerFechaHoraActual();

    if (!this.estadoRecibidoEnCMDestino) throw new NotFoundException('Estado RecibidoEnCMDestino no encontrado');
    bolsin.registrarRecepcion(this.estadoRecibidoEnCMDestino, this.fechaHoraActual, this.empleadoLogueado!);
    await this.repos.guardarBolsin(bolsin);

    if (!this.estadoRecibidoYAceptado) throw new NotFoundException('Estado RecibidoYAceptado no encontrado');
    for (const remito of bolsin.remitos) {
      remito.recibirRemito(this.estadoRecibidoYAceptado, this.fechaHoraActual);
      await this.repos.guardarRemito(remito);
    }

    for (const remito of bolsin.remitos) {
      for (const detalle of remito.detallesRemito) {
        const doc = detalle.getDocumentacion();
        const opcion = dto.opciones.find(o => o.documentacionId === doc.id)?.opcion;
        doc.procesarRecepcion(opcion, todosLosEstados, this.empleadoLogueado!);
        await this.repos.guardarDocumentacion(doc);
      }
    }

    this.llamarCUNotificarRecepcionBolsin();
    return this.finCU(bolsin);
  }

  // ── Paso 61 ────────────────────────────────────────────────────────────

  llamarCUNotificarRecepcionBolsin(): void {
    // Extensión a CU de notificación (fuera del alcance del CU28)
  }

  // ── Paso 63 ────────────────────────────────────────────────────────────

  private finCU(bolsin: Bolsin): ResultadoRecepcionDto {
    return bolsin.obtenerResultadoRecepcion();
  }

  // ── Endpoint GET ───────────────────────────────────────────────────────

  async getBolsinesARecepcionar(usuarioId: number): Promise<BolsinesListaResponseDto> {
    await this.buscarEmpleadoLogueado(usuarioId);
    this.buscarCMDelUsuario();
    await this.obtenerBolsinesEnEstadoEnviado();
    return {
      cmUsuario: this.cmDestinoEmpleado?.getNombre() ?? null,
      bolsines: this.listarBolsines(),
    };
  }
}
