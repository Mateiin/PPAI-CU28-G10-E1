import { GestorRegRecepBolsin } from './gestor-reg-recep-bolsin.service';
import { RecepcionBolsinRepository } from '../persistencia/repositories/recepcion-bolsin.repository';
import { Bolsin } from '../dominio/entities/bolsin.entity';
import { Remito } from '../dominio/entities/remito.entity';
import { DetalleRemito } from '../dominio/entities/detalle-remito.entity';
import { Documentacion } from '../dominio/entities/documentacion.entity';
import { TipoDocumento } from '../dominio/entities/tipo-documento.entity';
import { AmbitoEstado } from '../dominio/entities/estado.entity';
import {
  EnBolsinEnviado,
  RecibidoEnCMDestino,
  RecibidoYAceptado,
  RecibidaYAceptada,
  NoRecibida,
  RecibidaYRechazada,
  ParaRedirigir,
} from '../dominio/entities/estados';
import { ComisionMedica } from '../dominio/entities/comision-medica.entity';
import { Empleado } from '../dominio/entities/empleado.entity';
import { Usuario } from '../dominio/entities/usuario.entity';
import { Sesion } from '../dominio/entities/sesion.entity';
import { CambioEstadoBolsin } from '../dominio/entities/cambio-estado-bolsin.entity';
import { CambioEstadoDocumentacion } from '../dominio/entities/cambio-estado-documentacion.entity';

describe('GestorRegRecepBolsin (Patrón State)', () => {
  function crearEscenario() {
    const cmOrigen = new ComisionMedica();
    cmOrigen.id = 1;
    cmOrigen.nombre = 'CM Central';

    const cmDestino = new ComisionMedica();
    cmDestino.id = 2;
    cmDestino.nombre = 'CM Villa María';

    const empleado = new Empleado();
    empleado.id = 1;
    empleado.nombre = 'Ana';
    empleado.apellido = 'González';
    empleado.cmAsignada = cmDestino;

    const usuario = new Usuario();
    usuario.id = 1;
    usuario.empleado = empleado;

    const sesion = new Sesion();
    sesion.id = 1;
    sesion.fechaHoraInicio = new Date('2026-06-21T08:00:00');
    sesion.fechaHoraFin = null;
    sesion.usuario = usuario;

    const tipo = new TipoDocumento();
    tipo.id = 1;
    tipo.nombre = 'Expediente';

    const estadoDocInicial = EnBolsinEnviado.new(AmbitoEstado.DOCUMENTACION);
    const estadoRemitoInicial = EnBolsinEnviado.new(AmbitoEstado.REMITO);
    const estadoBolsinInicial = EnBolsinEnviado.new(AmbitoEstado.BOLSIN);

    const doc1 = new Documentacion();
    doc1.id = 10;
    doc1.numero = 'DOC-001';
    doc1.asunto = 'Asunto 1';
    doc1.tipoDocumento = tipo;
    doc1.estadoActual = estadoDocInicial;
    doc1.cEstadosDocumento = [
      CambioEstadoDocumentacion.new(estadoDocInicial, new Date('2026-06-21T09:00:00'), doc1),
    ];

    const doc2 = new Documentacion();
    doc2.id = 20;
    doc2.numero = 'DOC-002';
    doc2.asunto = 'Asunto 2';
    doc2.tipoDocumento = tipo;
    doc2.estadoActual = estadoDocInicial;
    doc2.cEstadosDocumento = [
      CambioEstadoDocumentacion.new(estadoDocInicial, new Date('2026-06-21T09:00:00'), doc2),
    ];

    const dr1 = new DetalleRemito();
    dr1.id = 1;
    dr1.nombre = 'DOC-001';
    dr1.documentacion = doc1;

    const dr2 = new DetalleRemito();
    dr2.id = 2;
    dr2.nombre = 'DOC-002';
    dr2.documentacion = doc2;

    const remito = new Remito();
    remito.id = 1;
    remito.numero = 'REM-001';
    remito.estado = estadoRemitoInicial;
    remito.detallesRemito = [dr1, dr2];

    const bolsin = new Bolsin();
    bolsin.id = 100;
    bolsin.nroBolsin = 'BOL-001';
    bolsin.fecha = new Date('2026-06-21');
    bolsin.nroPrecinto = 'PREC-001';
    bolsin.origen = cmOrigen;
    bolsin.destino = cmDestino;
    bolsin.estadoActual = estadoBolsinInicial;
    bolsin.remitos = [remito];
    bolsin.cEstadosBolsin = [
      CambioEstadoBolsin.new(estadoBolsinInicial, new Date('2026-06-21T08:30:00'), bolsin, empleado),
    ];

    const repoMock = {
      buscarSesionesPorUsuario: jest.fn().mockResolvedValue([sesion]),
      buscarTodosBolsines: jest.fn().mockResolvedValue([bolsin]),
      guardarRecepcion: jest.fn().mockResolvedValue(undefined),
    } as unknown as RecepcionBolsinRepository;

    return {
      gestor: new GestorRegRecepBolsin(repoMock),
      repoMock,
      bolsin,
      remito,
      doc1,
      doc2,
      empleado,
    };
  }

  it('transiciona Bolsín, Remito y Documentaciones usando subclases concretas de Estado (aceptar y faltante)', async () => {
    const { gestor, repoMock, bolsin, remito, doc1, doc2 } = crearEscenario();

    const resultado = await gestor.registrarRecepcionDeBolsin({
      usuarioId: 1,
      bolsinId: 100,
      opciones: [
        { documentacionId: 10, opcion: 'aceptar' },
        { documentacionId: 20, opcion: 'faltante' },
      ],
    });

    // Bolsín
    expect(resultado.getEstadoActual()).toBeInstanceOf(RecibidoEnCMDestino);
    expect(resultado.getNombreEstadoActual()).toBe('RecibidoEnCMDestino');
    expect(bolsin.cEstadosBolsin).toHaveLength(2);
    expect(bolsin.cEstadosBolsin[0].sosUltimo()).toBe(false);
    expect(bolsin.cEstadosBolsin[1].sosUltimo()).toBe(true);
    expect(bolsin.cEstadosBolsin[1].getEstado()).toBe(bolsin.getEstadoActual());

    // Remito
    expect(remito.getEstado()).toBeInstanceOf(RecibidoYAceptado);
    expect(remito.getEstado()?.getNombre()).toBe('RecibidoYAceptado');

    // Documentación 1 (flujo principal: aceptar)
    expect(doc1.getEstadoActual()).toBeInstanceOf(RecibidaYAceptada);
    expect(doc1.getEstadoActualNombre()).toBe('RecibidaYAceptada');
    expect(doc1.cEstadosDocumento).toHaveLength(2);
    expect(doc1.cEstadosDocumento[0].sosUltimo()).toBe(false);
    expect(doc1.cEstadosDocumento[1].sosUltimo()).toBe(true);
    expect(doc1.cEstadosDocumento[1].getEstado()).toBe(doc1.getEstadoActual());

    // Documentación 2 (flujo alternativo: faltante)
    expect(doc2.getEstadoActual()).toBeInstanceOf(NoRecibida);
    expect(doc2.getEstadoActualNombre()).toBe('NoRecibida');
    expect(doc2.cEstadosDocumento[0].sosUltimo()).toBe(false);
    expect(doc2.cEstadosDocumento[1].sosUltimo()).toBe(true);

    expect(repoMock.guardarRecepcion).toHaveBeenCalledWith(bolsin, [remito], [doc1, doc2]);
  });

  it('soporta flujos alternativos rechazar y redirigir con subclases concretas de Estado', async () => {
    const { gestor, doc1, doc2 } = crearEscenario();

    await gestor.registrarRecepcionDeBolsin({
      usuarioId: 1,
      bolsinId: 100,
      opciones: [
        { documentacionId: 10, opcion: 'rechazar' },
        { documentacionId: 20, opcion: 'redirigir' },
      ],
    });

    expect(doc1.getEstadoActual()).toBeInstanceOf(RecibidaYRechazada);
    expect(doc1.getEstadoActualNombre()).toBe('RecibidaYRechazada');

    expect(doc2.getEstadoActual()).toBeInstanceOf(ParaRedirigir);
    expect(doc2.getEstadoActualNombre()).toBe('ParaRedirigir');
  });

  it('rechaza transiciones inválidas cuando el contexto ya cambió de estado', async () => {
    const { gestor, bolsin, doc1, empleado } = crearEscenario();

    await gestor.registrarRecepcionDeBolsin({
      usuarioId: 1,
      bolsinId: 100,
      opciones: [
        { documentacionId: 10, opcion: 'aceptar' },
        { documentacionId: 20, opcion: 'aceptar' },
      ],
    });

    expect(() => bolsin.registrarRecepcion(empleado, new Date())).toThrow(
      "Operación 'registrarRecepcion' no permitida desde el estado 'RecibidoEnCMDestino'",
    );

    expect(() => doc1.aceptarDoc(empleado, new Date())).toThrow(
      "Operación 'aceptarDoc' no permitida desde el estado 'RecibidaYAceptada'",
    );
  });
});
