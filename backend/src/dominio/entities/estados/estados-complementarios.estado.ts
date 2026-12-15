import { ChildEntity } from 'typeorm';
import { AmbitoEstado, Estado } from '../estado.entity';

@ChildEntity('Preparado')
export class Preparado extends Estado {
  constructor() {
    super();
    this.nombre = 'Preparado';
    this.descripcion = 'Bolsín preparado para envío';
    this.ambito = AmbitoEstado.BOLSIN;
  }

  static new(): Preparado {
    return new Preparado();
  }
}

@ChildEntity('EnBolsinSaliente')
export class EnBolsinSaliente extends Estado {
  constructor(ambito: AmbitoEstado = AmbitoEstado.BOLSIN) {
    super();
    this.nombre = 'EnBolsinSaliente';
    this.descripcion = 'En bolsín saliente';
    this.ambito = ambito;
  }

  static new(ambito: AmbitoEstado = AmbitoEstado.BOLSIN): EnBolsinSaliente {
    return new EnBolsinSaliente(ambito);
  }
}

@ChildEntity('Registrada')
export class Registrada extends Estado {
  constructor() {
    super();
    this.nombre = 'Registrada';
    this.descripcion = 'Documentación registrada';
    this.ambito = AmbitoEstado.DOCUMENTACION;
  }

  static new(): Registrada {
    return new Registrada();
  }
}

@ChildEntity('EnRemito')
export class EnRemito extends Estado {
  constructor() {
    super();
    this.nombre = 'EnRemito';
    this.descripcion = 'Documentación en remito';
    this.ambito = AmbitoEstado.DOCUMENTACION;
  }

  static new(): EnRemito {
    return new EnRemito();
  }
}

@ChildEntity('DeBaja')
export class DeBaja extends Estado {
  constructor() {
    super();
    this.nombre = 'DeBaja';
    this.descripcion = 'Documentación dada de baja';
    this.ambito = AmbitoEstado.DOCUMENTACION;
  }

  static new(): DeBaja {
    return new DeBaja();
  }
}
