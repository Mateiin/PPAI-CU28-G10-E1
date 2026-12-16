import {
  OpcionDeRecepcion,
  OpcionFaltante,
  OpcionRechazar,
  OpcionRedirigir,
} from './opcion-de-recepcion';

/**
 * Catálogo de opciones de recepción de los flujos alternativos, indexado por el
 * nombre con el que llegan desde la pantalla.
 *
 * 'aceptar' (flujo principal) y cualquier nombre desconocido no están en el
 * catálogo: devuelven null y la documentación sigue el camino directo a aceptarDoc,
 * igual que la rama `default` del `switch` original.
 */
export class CatalogoOpcionesDeRecepcion {
  private static instancia: CatalogoOpcionesDeRecepcion | null = null;

  private readonly opciones: Map<string, OpcionDeRecepcion> = new Map();

  private constructor() {
    this.opciones.set('faltante', new OpcionFaltante());
    this.opciones.set('rechazar', new OpcionRechazar());
    this.opciones.set('redirigir', new OpcionRedirigir());
  }

  static obtener(): CatalogoOpcionesDeRecepcion {
    if (CatalogoOpcionesDeRecepcion.instancia === null) {
      CatalogoOpcionesDeRecepcion.instancia = new CatalogoOpcionesDeRecepcion();
    }
    return CatalogoOpcionesDeRecepcion.instancia;
  }

  buscar(nombre: string): OpcionDeRecepcion | null {
    return this.opciones.get(nombre) ?? null;
  }
}
