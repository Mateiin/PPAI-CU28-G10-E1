import { Injectable } from '@nestjs/common';
import { Bolsin } from '../../dominio/entities/bolsin.entity';
import { ComisionMedica } from '../../dominio/entities/comision-medica.entity';
import {
  BolsinResponseDto,
  BolsinesListaResponseDto,
  DocumentacionProcesadaDto,
  ResultadoRecepcionDto,
} from '../dto/bolsin-response.dto';

@Injectable()
export class RecepcionBolsinMapper {
  toBolsinResponseDto(bolsin: Bolsin): BolsinResponseDto {
    return new BolsinResponseDto(
      bolsin.getId(),
      bolsin.getNroBolsin(),
      bolsin.getFecha()?.toString() ?? null,
      bolsin.getNroPrecinto(),
      bolsin.getNombreCMOrigen(),
      bolsin.getNombreCMDestino(),
      bolsin.obtenerInformacionRemito(),
    );
  }

  toBolsinesListaResponseDto(
    cmUsuario: ComisionMedica | null,
    bolsines: Bolsin[],
  ): BolsinesListaResponseDto {
    const nombreCM = cmUsuario?.getNombre() ?? null;
    const dtos: BolsinResponseDto[] = [];
    for (const bolsin of bolsines) {
      dtos.push(this.toBolsinResponseDto(bolsin));
    }
    return new BolsinesListaResponseDto(nombreCM, dtos);
  }

  toResultadoRecepcionDto(bolsin: Bolsin): ResultadoRecepcionDto {
    const bolsinId = bolsin.getId();
    const nroBolsin = bolsin.getNroBolsin();
    const estadoFinal = bolsin.getNombreEstadoActual();
    const procesadas: DocumentacionProcesadaDto[] = [];
    for (const doc of bolsin.obtenerDocumentaciones()) {
      procesadas.push(
        new DocumentacionProcesadaDto(doc.getId(), doc.getNumero(), doc.getEstadoActualNombre()),
      );
    }
    return new ResultadoRecepcionDto(bolsinId, nroBolsin, estadoFinal, procesadas);
  }
}
