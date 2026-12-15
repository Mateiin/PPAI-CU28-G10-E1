import { Injectable } from '@nestjs/common';
import { Bolsin } from '../../dominio/entities/bolsin.entity';
import { ComisionMedica } from '../../dominio/entities/comision-medica.entity';
import {
  BolsinResponseDto,
  BolsinesListaResponseDto,
  ResultadoRecepcionDto,
} from '../dto/bolsin-response.dto';

@Injectable()
export class RecepcionBolsinMapper {
  toBolsinResponseDto(bolsin: Bolsin): BolsinResponseDto {
    return {
      id: bolsin.getId(),
      nroBolsin: bolsin.getNroBolsin(),
      fecha: bolsin.getFecha()?.toString() ?? null,
      nroPrecinto: bolsin.getNroPrecinto(),
      cmOrigen: bolsin.getNombreCMOrigen(),
      cmDestino: bolsin.getNombreCMDestino(),
      remitos: bolsin.obtenerInformacionRemito(),
    };
  }

  toBolsinesListaResponseDto(
    cmUsuario: ComisionMedica | null,
    bolsines: Bolsin[],
  ): BolsinesListaResponseDto {
    return {
      cmUsuario: cmUsuario?.getNombre() ?? null,
      bolsines: bolsines.map((bolsin) => this.toBolsinResponseDto(bolsin)),
    };
  }

  toResultadoRecepcionDto(bolsin: Bolsin): ResultadoRecepcionDto {
    return {
      bolsinId: bolsin.getId(),
      nroBolsin: bolsin.getNroBolsin(),
      estadoFinal: bolsin.getNombreEstadoActual(),
      documentacionesProcesadas: bolsin.obtenerDocumentaciones().map((doc) => ({
        id: doc.getId(),
        numero: doc.getNumero(),
        estadoFinal: doc.getEstadoActualNombre(),
      })),
    };
  }
}
