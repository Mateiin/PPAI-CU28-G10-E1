export class DocumentacionResponseDto {
  constructor(
    readonly id: number,
    readonly numero: string,
    readonly asunto: string | null,
    readonly tipoDocumento: string | null,
    readonly estadoActual: string | null,
  ) {}
}

export class RemitoResponseDto {
  constructor(
    readonly numero: string,
    readonly documentaciones: DocumentacionResponseDto[],
  ) {}
}

export class BolsinResponseDto {
  constructor(
    readonly id: number,
    readonly nroBolsin: string,
    readonly fecha: string | null,
    readonly nroPrecinto: string | null,
    readonly cmOrigen: string | null,
    readonly cmDestino: string | null,
    readonly remitos: RemitoResponseDto[],
  ) {}
}

export class BolsinesListaResponseDto {
  constructor(
    readonly cmUsuario: string | null,
    readonly bolsines: BolsinResponseDto[],
  ) {}
}

export class DocumentacionProcesadaDto {
  constructor(
    readonly id: number,
    readonly numero: string,
    readonly estadoFinal: string | null,
  ) {}
}

export class ResultadoRecepcionDto {
  constructor(
    readonly bolsinId: number,
    readonly nroBolsin: string,
    readonly estadoFinal: string | null,
    readonly documentacionesProcesadas: DocumentacionProcesadaDto[],
  ) {}
}
