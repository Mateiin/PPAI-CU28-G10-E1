import { GestorRegRecepBolsin } from './gestor-reg-recep-bolsin.service';
import { RecepcionBolsinRepository } from '../persistencia/repositories/recepcion-bolsin.repository';
import { Bolsin } from '../dominio/entities/bolsin.entity';
import { Remito } from '../dominio/entities/remito.entity';
import { DetalleRemito } from '../dominio/entities/detalle-remito.entity';
import { Documentacion } from '../dominio/entities/documentacion.entity';
import { TipoDocumento } from '../dominio/entities/tipo-documento.entity';
import { Estado, AmbitoEstado } from '../dominio/entities/estado.entity';
import { ComisionMedica } from '../dominio/entities/comision-medica.entity';
import { Empleado } from '../dominio/entities/empleado.entity';
import { Usuario } from '../dominio/entities/usuario.entity';
import { Sesion } from '../dominio/entities/sesion.entity';
import { CambioEstadoBolsin } from '../dominio/entities/cambio-estado-bolsin.entity';
import { CambioEstadoDocumentacion } from '../dominio/entities/cambio-estado-documentacion.entity';

function crearEstado(id: number, nombre: string, ambito: AmbitoEstado): Estado {
  const e = new Estado();
  e.id = id;
  e.nombre = nombre;
  e.ambito = ambito;
  return e;
}

describe('GestorRegRecepBolsin (delegaciones OOP)', () => {
  const estados = [
    crearEstado(1, 'EnBolsinEnviado', AmbitoEstado.BOLSIN),
    crearEstado(2, 'RecibidoEnCMDestino', AmbitoEstado.BOLSIN),
    crearEstado(3, 'RecibidoYAceptado', AmbitoEstado.REMITO),
    crearEstado(4, 'EnBolsinEnviado', AmbitoEstado.DOCUMENTACION),
    crearEstado(5, 'RecibidaYAceptada', AmbitoEstado.DOCUMENTACION),
    crearEstado(6, 'RecibidaYRechazada', AmbitoEstado.DOCUMENTACION),
    crearEstado(7, 'NoRecibida', AmbitoEstado.DOCUMENTACION),
    crearEstado(8, 'ParaRedirigir', AmbitoEstado.DOCUMENTACION),
  ];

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

    const doc1 = new Documentacion();
    doc1.id = 10;
    doc1.numero = 'DOC-001';
    doc1.asunto = 'Asunto 1';
    doc1.tipoDocumento = tipo;
    doc1.cEstadosDocumento = [
      CambioEstadoDocumentacion.new(estados[3], new Date('2026-06-21T09:00:00'), doc1),
    ];

    const doc2 = new Documentacion();
    doc2.id = 20;
    doc2.numero = 'DOC-002';
    doc2.asunto = 'Asunto 2';
    doc2.tipoDocumento = tipo;
    doc2.cEstadosDocumento = [
      CambioEstadoDocumentacion.new(estados[3], new Date('2026-06-21T09:00:00'), doc2),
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
    remito.detallesRemito = [dr1, dr2];

    const bolsin = new Bolsin();
    bolsin.id = 100;
    bolsin.nroBolsin = 'BOL-001';
    bolsin.fecha = new Date('2026-06-21');
    bolsin.nroPrecinto = 'PREC-001';
    bolsin.origen = cmOrigen;
    bolsin.destino = cmDestino;
    bolsin.remitos = [remito];
    bolsin.cEstadosBolsin = [
      CambioEstadoBolsin.new(estados[0], new Date('2026-06-21T08:30:00'), bolsin, empleado),
    ];

    const repoMock = {
      buscarSesionesPorUsuario: jest.fn().mockResolvedValue([sesion]),
      buscarTodosBolsines: jest.fn().mockResolvedValue([bolsin]),
      buscarTodosEstados: jest.fn().mockResolvedValue(estados),
      guardarRecepcion: jest.fn().mockResolvedValue(undefined),
    } as unknown as RecepcionBolsinRepository;

    return { gestor: new GestorRegRecepBolsin(repoMock), repoMock, bolsin, remito, doc1, doc2 };
  }

  it('registra recepción cerrando cambios de estado anteriores y aplicando opciones', async () => {
    const { gestor, repoMock, bolsin, remito, doc1, doc2 } = crearEscenario();

    const resultado = await gestor.registrarRecepcionDeBolsin({
      usuarioId: 1,
      bolsinId: 100,
      opciones: [
        { documentacionId: 10, opcion: 'aceptar' },
        { documentacionId: 20, opcion: 'faltante' },
      ],
    });

    expect(resultado.getNombreEstadoActual()).toBe('RecibidoEnCMDestino');
    expect(bolsin.cEstadosBolsin).toHaveLength(2);
    expect(bolsin.cEstadosBolsin[0].sosUltimo()).toBe(false);
    expect(bolsin.cEstadosBolsin[1].sosUltimo()).toBe(true);

    expect(remito.getEstado()?.getNombre()).toBe('RecibidoYAceptado');

    expect(doc1.getEstadoActualNombre()).toBe('RecibidaYAceptada');
    expect(doc1.cEstadosDocumento).toHaveLength(2);
    expect(doc1.cEstadosDocumento[0].sosUltimo()).toBe(false);
    expect(doc1.cEstadosDocumento[1].sosUltimo()).toBe(true);

    expect(doc2.getEstadoActualNombre()).toBe('NoRecibida');
    expect(doc2.cEstadosDocumento[0].sosUltimo()).toBe(false);
    expect(doc2.cEstadosDocumento[1].sosUltimo()).toBe(true);

    expect(repoMock.guardarRecepcion).toHaveBeenCalledWith(bolsin, [remito], [doc1, doc2]);
  });

  it('soporta flujos alternativos rechazar y redirigir', async () => {
    const { gestor, doc1, doc2 } = crearEscenario();

    await gestor.registrarRecepcionDeBolsin({
      usuarioId: 1,
      bolsinId: 100,
      opciones: [
        { documentacionId: 10, opcion: 'rechazar' },
        { documentacionId: 20, opcion: 'redirigir' },
      ],
    });

    expect(doc1.getEstadoActualNombre()).toBe('RecibidaYRechazada');
    expect(doc2.getEstadoActualNombre()).toBe('ParaRedirigir');
  });
});
