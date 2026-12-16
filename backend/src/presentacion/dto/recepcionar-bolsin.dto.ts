import { Type } from 'class-transformer';
import { IsArray, IsIn, IsInt, ValidateNested } from 'class-validator';

export class OpcionRecepcionDto {
  @IsInt()
  documentacionId: number;

  @IsIn(['aceptar', 'rechazar', 'faltante', 'redirigir'])
  opcion: 'aceptar' | 'rechazar' | 'faltante' | 'redirigir';
}

/**
 * Indica a class-transformer qué clase instanciar para cada elemento de `opciones`.
 * Se pasa como referencia a un método estático (no como función anónima).
 */
export class TipoOpcionRecepcion {
  static obtener(): typeof OpcionRecepcionDto {
    return OpcionRecepcionDto;
  }
}

export class RecepcionarBolsinDto {
  @IsInt()
  usuarioId: number;

  @IsInt()
  bolsinId: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(TipoOpcionRecepcion.obtener)
  opciones: OpcionRecepcionDto[];
}
