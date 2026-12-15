import { ChildEntity } from 'typeorm';
import { AmbitoEstado, Estado } from '../estado.entity';

@ChildEntity('RecibidoEnCMDestino')
export class RecibidoEnCMDestino extends Estado {
  constructor() {
    super();
    this.nombre = 'RecibidoEnCMDestino';
    this.descripcion = 'Bolsín recibido en CM destino';
    this.ambito = AmbitoEstado.BOLSIN;
  }

  static new(): RecibidoEnCMDestino {
    return new RecibidoEnCMDestino();
  }

  override esRecibidoEnCMDestino(): boolean {
    return true;
  }
}
