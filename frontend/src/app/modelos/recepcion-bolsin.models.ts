export interface DocumentacionDto {
  id: number;
  numero: string;
  asunto: string | null;
  tipoDocumento: string | null;
  estadoActual: string | null;
}

export interface RemitoDto {
  numero: string;
  documentaciones: DocumentacionDto[];
}

export interface BolsinDto {
  id: number;
  nroBolsin: string;
  fecha: string | null;
  nroPrecinto: string | null;
  cmOrigen: string | null;
  cmDestino: string | null;
  remitos: RemitoDto[];
}

export interface BolsinesListaResponse {
  cmUsuario: string | null;
  bolsines: BolsinDto[];
}

export type OpcionRecepcion = 'aceptar' | 'rechazar' | 'faltante' | 'redirigir';

export class OpcionRecepcionRequest {
  constructor(
    readonly documentacionId: number,
    readonly opcion: OpcionRecepcion,
  ) {}
}

export class RecepcionarBolsinRequest {
  constructor(
    readonly usuarioId: number,
    readonly bolsinId: number,
    readonly opciones: OpcionRecepcionRequest[],
  ) {}
}

/** Opción del menú de recepción que se le muestra al Encargado de Bolsines. */
export class OpcionMenuRecepcion {
  constructor(
    readonly valor: number,
    readonly etiqueta: string,
    /** Opción que se envía para las documentaciones marcadas como afectadas. */
    readonly opcionParaAfectadas: OpcionRecepcion,
  ) {}
}

/** Remito tal como lo muestra la pantalla: número y sus documentaciones. */
export class RemitoVista {
  constructor(
    readonly numero: string,
    readonly documentaciones: DocumentacionDto[],
  ) {}
}

export interface ResultadoRecepcion {
  bolsinId: number;
  nroBolsin: string;
  estadoFinal: string | null;
  documentacionesProcesadas: {
    id: number;
    numero: string;
    estadoFinal: string | null;
  }[];
}
