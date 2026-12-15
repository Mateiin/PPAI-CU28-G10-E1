import { Body, Controller, Get, Post, Query, ParseIntPipe } from '@nestjs/common';
import { GestorRegRecepBolsin } from '../../negocio/gestor-reg-recep-bolsin.service';
import { RecepcionarBolsinDto } from '../dto/recepcionar-bolsin.dto';
import {
  BolsinesListaResponseDto,
  ResultadoRecepcionDto,
} from '../dto/bolsin-response.dto';
import { RecepcionBolsinMapper } from '../mappers/recepcion-bolsin.mapper';

@Controller('recepcion-bolsin')
export class RecepcionBolsinController {
  constructor(
    private readonly gestor: GestorRegRecepBolsin,
    private readonly mapper: RecepcionBolsinMapper,
  ) {}

  @Get('bolsines')
  async getBolsinesARecepcionar(
    @Query('usuarioId', ParseIntPipe) usuarioId: number,
  ): Promise<BolsinesListaResponseDto> {
    const resultado = await this.gestor.getBolsinesARecepcionar(usuarioId);
    return this.mapper.toBolsinesListaResponseDto(
      resultado.cmUsuario,
      resultado.bolsines,
    );
  }

  @Post('recepcionar')
  async recepcionar(@Body() dto: RecepcionarBolsinDto): Promise<ResultadoRecepcionDto> {
    const bolsinRecepcionado = await this.gestor.registrarRecepcionDeBolsin({
      usuarioId: dto.usuarioId,
      bolsinId: dto.bolsinId,
      opciones: dto.opciones,
    });
    return this.mapper.toResultadoRecepcionDto(bolsinRecepcionado);
  }
}
