import { ChildEntity } from 'typeorm';
import { AmbitoEstado, Estado } from '../estado.entity';

@ChildEntity('RecibidoYAceptado')
export class RecibidoYAceptado extends Estado {
  constructor() {
    super();
    this.nombre = 'RecibidoYAceptado';
    this.descripcion = 'Remito recibido y aceptado';
    this.ambito = AmbitoEstado.REMITO;
  }

  static new(): RecibidoYAceptado {
    return new RecibidoYAceptado();
  }

  override esRecibidoYAceptado(): boolean {
    return true;
  }
}
