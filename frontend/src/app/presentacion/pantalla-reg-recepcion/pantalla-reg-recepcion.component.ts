import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Observer } from 'rxjs';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RecepcionBolsinService } from '../../servicios/recepcion-bolsin.service';
import {
  BolsinDto,
  BolsinesListaResponse,
  DocumentacionDto,
  OpcionMenuRecepcion,
  OpcionRecepcion,
  OpcionRecepcionRequest,
  RemitoVista,
  ResultadoRecepcion,
} from '../../modelos/recepcion-bolsin.models';

type Fase = 'lista' | 'opcion' | 'marcar';

/** Observador de la carga del listado de bolsines (reemplaza los callbacks de subscribe). */
class ObservadorCargaBolsines implements Observer<BolsinesListaResponse> {
  constructor(
    private readonly pantalla: PantallaRegRecepcionComponent,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  next(data: BolsinesListaResponse): void {
    this.pantalla.mostrarCMDelUsuario(data.cmUsuario);
    this.pantalla.bolsines = data.bolsines;
    this.pantalla.cargando = false;
    this.cdr.detectChanges();
  }

  error(): void {
    this.pantalla.error =
      'No se pudieron cargar los bolsines. Verificar que el backend esté activo.';
    this.pantalla.cargando = false;
    this.cdr.detectChanges();
  }

  complete(): void {}
}

/** Observador del registro de la recepción (reemplaza los callbacks de subscribe). */
class ObservadorRecepcion implements Observer<ResultadoRecepcion> {
  constructor(
    private readonly pantalla: PantallaRegRecepcionComponent,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  next(res: ResultadoRecepcion): void {
    this.pantalla.procesando = false;
    this.pantalla.notificarOperacionExitosa(res.nroBolsin);
  }

  error(): void {
    this.pantalla.procesando = false;
    this.pantalla.error = 'Error al procesar la recepción.';
    this.cdr.detectChanges();
  }

  complete(): void {}
}

@Component({
  selector: 'app-pantalla-reg-recepcion',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './pantalla-reg-recepcion.component.html',
})
export class PantallaRegRecepcionComponent implements OnInit {
  // Atributos de la pantalla (diagrama)
  nombreCM: string | null = null;
  bolsines: BolsinDto[] = [];
  bolsinSeleccionado: BolsinDto | null = null;

  // Flujo por fases
  fase: Fase = 'lista';
  opcionGlobal: number | null = null;
  docsAfectadas = new Set<number>();

  // Filtros del listado (A1/A2)
  filtroPrecinto = '';
  filtroCMOrigen = '';

  // Estado UI
  ventanaHabilitada = false;
  cargando = false;
  procesando = false;
  error: string | null = null;
  resultado: string | null = null;

  readonly opcionesRecepcion: OpcionMenuRecepcion[] = [
    new OpcionMenuRecepcion(1, 'El contenido del bolsín es igual al registrado', 'aceptar'),
    new OpcionMenuRecepcion(
      2,
      'No se recibe toda la documentación asociada a los remitos',
      'faltante',
    ),
    new OpcionMenuRecepcion(3, 'Existe documentación que no corresponde al destino', 'rechazar'),
    new OpcionMenuRecepcion(4, 'La documentación se debe redirigir a otra área', 'redirigir'),
  ];

  constructor(
    private readonly service: RecepcionBolsinService,
    private readonly cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {}

  // ── Paso 1: el EB selecciona la opción ────────────────────────────────
  // 1.opcionRegistrarRecepcionDeBolsin()
  opcionRegistrarRecepcionDeBolsin(): void {
    this.ventanaHabilitada = true;
    this.abrirVentana();
  }

  // ── Paso 2: abrirVentana ───────────────────────────────────────────────
  // 2.abrirVentana()
  abrirVentana(): void {
    this.cargando = true;
    this.error = null;
    this.service
      .getBolsinesARecepcionar()
      .subscribe(new ObservadorCargaBolsines(this, this.cdr));
  }

  // 10.mostrarCMDelUsuario()
  mostrarCMDelUsuario(cm: string | null): void {
    this.nombreCM = cm;
  }

  // ── Filtro para A1/A2 ──────────────────────────────────────────────────
  // 20.mostrarListadoBolsines()
  mostrarListadoBolsines(): BolsinDto[] {
    const filtrados: BolsinDto[] = [];
    for (const b of this.bolsines) {
      const matchPrecinto =
        !this.filtroPrecinto ||
        b.nroPrecinto?.toLowerCase().includes(this.filtroPrecinto.toLowerCase());
      const matchCM =
        !this.filtroCMOrigen ||
        b.cmOrigen?.toLowerCase().includes(this.filtroCMOrigen.toLowerCase());
      if (matchPrecinto && matchCM) {
        filtrados.push(b);
      }
    }
    return filtrados;
  }

  // ── Paso 5: seleccionarBolsin ──────────────────────────────────────────
  // 21.seleccionarBolsin()
  seleccionarBolsin(bolsin: BolsinDto): void {
    this.bolsinSeleccionado = bolsin;
    this.opcionGlobal = null;
    this.docsAfectadas = new Set();
    this.resultado = null;
    this.error = null;
    this.fase = 'opcion';
  }

  // ── Paso 7→8: elegir opción global ────────────────────────────────────
  elegirOpcion(): void {
    if (!this.opcionGlobal) return;
    if (this.opcionGlobal === 1) {
      this.confirmarSelec();
    } else {
      this.docsAfectadas = new Set();
      this.fase = 'marcar';
    }
  }

  toggleDoc(docId: number): void {
    if (this.docsAfectadas.has(docId)) {
      this.docsAfectadas.delete(docId);
    } else {
      this.docsAfectadas.add(docId);
    }
  }

  estaAfectada(docId: number): boolean {
    return this.docsAfectadas.has(docId);
  }

  todasLasDocumentaciones(): DocumentacionDto[] {
    const documentaciones: DocumentacionDto[] = [];
    if (this.bolsinSeleccionado) {
      for (const remito of this.bolsinSeleccionado.remitos) {
        documentaciones.push(...remito.documentaciones);
      }
    }
    return documentaciones;
  }

  // 30.mostrarRemitosYDocumentacion()
  mostrarRemitosYDocumentacion(): RemitoVista[] {
    const remitos: RemitoVista[] = [];
    if (this.bolsinSeleccionado) {
      for (const r of this.bolsinSeleccionado.remitos) {
        remitos.push(new RemitoVista(r.numero, r.documentaciones));
      }
    }
    return remitos;
  }

  // 31.mostrarOpcionesDeRecepcion()
  mostrarOpcionesDeRecepcion(): OpcionMenuRecepcion[] {
    return this.opcionesRecepcion;
  }

  // 32.seleccionarOpcionDeRecepcion()
  seleccionarOpcionDeRecepcion(valor: number): void {
    this.opcionGlobal = valor;
  }

  // 34.solicitarConfirmacion()
  solicitarConfirmacion(
    mensaje = '¿Confirma el registro de la recepción del bolsín?',
  ): boolean {
    return window.confirm(mensaje);
  }

  // ── Paso 9-10: confirmar ───────────────────────────────────────────────
  // 35.confirmarSelec()
  confirmarSelec(): void {
    if (!this.bolsinSeleccionado || !this.opcionGlobal) return;

    const confirmado = this.solicitarConfirmacion();
    if (!confirmado) return;

    this.procesando = true;
    this.error = null;

    this.service
      .recepcionar(this.bolsinSeleccionado.id, this.buildOpciones())
      .subscribe(new ObservadorRecepcion(this, this.cdr));
  }

  // 62.notificarOperacionExitosa()
  notificarOperacionExitosa(nroBolsin: string): void {
    this.resultado = `Bolsín ${nroBolsin} recepcionado exitosamente.`;
    this.fase = 'lista';
    this.bolsinSeleccionado = null;
    this.opcionGlobal = null;
    this.cdr.detectChanges();
    this.abrirVentana();
  }

  // ── Paso cancelar (Obs. 1) ─────────────────────────────────────────────
  cancelar(): void {
    this.bolsinSeleccionado = null;
    this.opcionGlobal = null;
    this.docsAfectadas = new Set();
    this.resultado = null;
    this.error = null;
    this.fase = 'lista';
  }

  volverAOpciones(): void {
    this.fase = 'opcion';
    this.docsAfectadas = new Set();
  }

  volverAlInicio(): void {
    localStorage.clear();
    sessionStorage.clear();
    history.replaceState(null, '', location.origin);
    location.reload();
  }

  // ── Helpers ────────────────────────────────────────────────────────────

  private buildOpciones(): OpcionRecepcionRequest[] {
    const opciones: OpcionRecepcionRequest[] = [];
    for (const doc of this.todasLasDocumentaciones()) {
      opciones.push(new OpcionRecepcionRequest(doc.id, this.resolverOpcionDoc(doc.id)));
    }
    return opciones;
  }

  private resolverOpcionDoc(docId: number): OpcionRecepcion {
    if (!this.docsAfectadas.has(docId)) return 'aceptar';
    for (const opcionMenu of this.opcionesRecepcion) {
      if (opcionMenu.valor === this.opcionGlobal) {
        return opcionMenu.opcionParaAfectadas;
      }
    }
    return 'aceptar';
  }
}
