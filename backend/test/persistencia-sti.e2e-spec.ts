import { DataSource } from 'typeorm';

import { ComisionMedica } from '../src/dominio/entities/comision-medica.entity';
import { Empleado } from '../src/dominio/entities/empleado.entity';
import { Usuario } from '../src/dominio/entities/usuario.entity';
import { Sesion } from '../src/dominio/entities/sesion.entity';
import { TipoDocumento } from '../src/dominio/entities/tipo-documento.entity';
import { Documentacion } from '../src/dominio/entities/documentacion.entity';
import { DetalleRemito } from '../src/dominio/entities/detalle-remito.entity';
import { Remito } from '../src/dominio/entities/remito.entity';
import { Bolsin } from '../src/dominio/entities/bolsin.entity';
import { Estado, AmbitoEstado } from '../src/dominio/entities/estado.entity';
import { CambioEstadoBolsin } from '../src/dominio/entities/cambio-estado-bolsin.entity';
import { CambioEstadoDocumentacion } from '../src/dominio/entities/cambio-estado-documentacion.entity';
import {
  ESTADOS_CONCRETOS,
  EnBolsinEnviado,
  RecibidoEnCMDestino,
  RecibidoYAceptado,
  RecibidaYAceptada,
  NoRecibida,
  RecibidaYRechazada,
  ParaRedirigir,
} from '../src/dominio/entities/estados';
import { RecepcionBolsinRepository } from '../src/persistencia/repositories/recepcion-bolsin.repository';
import { GestorRegRecepBolsin } from '../src/negocio/gestor-reg-recep-bolsin.service';

/**
 * Persistencia del Patrón State con STI contra PostgreSQL real.
 * Usa la base DB_NAME_TEST (por defecto "bolsines_test") y la recrea completa:
 * nunca apuntar a una base con datos.
 */
describe('Persistencia STI de Estado (PostgreSQL)', () => {
  let ds: DataSource;
  let gestor: GestorRegRecepBolsin;

  beforeAll(async () => {
    ds = new DataSource({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: Number(process.env.DB_PORT ?? 5432),
      username: process.env.DB_USER ?? 'postgres',
      password: process.env.DB_PASSWORD ?? 'postgres',
      database: process.env.DB_NAME_TEST ?? 'bolsines_test',
      ssl:
        process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      dropSchema: true,
      synchronize: true,
      entities: [
        ComisionMedica,
        Empleado,
        Usuario,
        Sesion,
        TipoDocumento,
        Documentacion,
        DetalleRemito,
        Remito,
        Bolsin,
        Estado,
        CambioEstadoBolsin,
        CambioEstadoDocumentacion,
        ...ESTADOS_CONCRETOS,
      ],
    });
    await ds.initialize();
  });

  afterAll(async () => {
    await ds.destroy();
  });

  beforeEach(async () => {
    await ds.synchronize(true);
    const repo = new RecepcionBolsinRepository(
      ds.getRepository(Bolsin),
      ds.getRepository(Remito),
      ds.getRepository(Documentacion),
      ds.getRepository(Sesion),
      ds,
    );
    gestor = new GestorRegRecepBolsin(repo);
    await sembrar();
  });

  async function sembrar(): Promise<void> {
    const guardar = <T extends object>(e: T) => ds.manager.save(e);
    const cm = await guardar(
      Object.assign(new ComisionMedica(), {
        nombre: 'CM Destino',
        codigo: 'CMD',
      }),
    );
    const origen = await guardar(
      Object.assign(new ComisionMedica(), {
        nombre: 'CM Origen',
        codigo: 'CMO',
      }),
    );
    const empleado = await guardar(
      Object.assign(new Empleado(), {
        nombre: 'Ana',
        apellido: 'G',
        cmAsignada: cm,
      }),
    );
    const usuario = await guardar(
      Object.assign(new Usuario(), {
        nombreUsuario: 'ana',
        hashPassword: 'x',
        empleado,
      }),
    );
    await guardar(
      Object.assign(new Sesion(), {
        fechaHoraInicio: new Date(),
        fechaHoraFin: null,
        usuario,
      }),
    );
    const tipo = await guardar(
      Object.assign(new TipoDocumento(), { nombre: 'Expediente' }),
    );

    const enviadoB = await guardar(EnBolsinEnviado.new(AmbitoEstado.BOLSIN));
    const enviadoR = await guardar(EnBolsinEnviado.new(AmbitoEstado.REMITO));
    const enviadoD = await guardar(
      EnBolsinEnviado.new(AmbitoEstado.DOCUMENTACION),
    );

    const docs: Documentacion[] = [];
    for (const n of ['D1', 'D2', 'D3', 'D4']) {
      const d = await guardar(
        Object.assign(new Documentacion(), {
          numero: n,
          tipoDocumento: tipo,
          estadoActual: enviadoD,
          cEstadosDocumento: [],
        }),
      );
      await guardar(
        CambioEstadoDocumentacion.new(
          enviadoD,
          new Date('2026-06-21T10:00:00'),
          d,
        ),
      );
      docs.push(d);
    }
    const remito = await guardar(
      Object.assign(new Remito(), {
        numero: 'R1',
        fecha: new Date('2026-06-21'),
        estado: enviadoR,
      }),
    );
    for (const d of docs)
      await guardar(
        Object.assign(new DetalleRemito(), {
          nombre: d.numero,
          remito,
          documentacion: d,
        }),
      );
    const bolsin = await guardar(
      Object.assign(new Bolsin(), {
        nroBolsin: 'B1',
        fecha: new Date('2026-06-21'),
        origen,
        destino: cm,
        estadoActual: enviadoB,
        cEstadosBolsin: [],
      }),
    );
    remito.bolsin = bolsin;
    await guardar(remito);
    await guardar(
      CambioEstadoBolsin.new(
        enviadoB,
        new Date('2026-06-21T08:00:00'),
        bolsin,
        empleado,
      ),
    );
  }

  const contarEstados = () => ds.getRepository(Estado).count();

  it('crea la columna discriminadora y estado_actual_id en bolsin y documentacion', async () => {
    const col = (t: string, c: string) =>
      ds.query(
        `select 1 from information_schema.columns where table_name=$1 and column_name=$2`,
        [t, c],
      );
    expect(await col('estado', 'tipo_estado')).toHaveLength(1);
    expect(await col('bolsin', 'estado_actual_id')).toHaveLength(1);
    expect(await col('documentacion', 'estado_actual_id')).toHaveLength(1);
  });

  it('al leer reconstruye la subclase concreta (instanceof)', async () => {
    const bolsin = await ds
      .getRepository(Bolsin)
      .findOneByOrFail({ nroBolsin: 'B1' });
    expect(bolsin.estadoActual).toBeInstanceOf(EnBolsinEnviado);
    expect(bolsin.sosEnviado()).toBe(true);
    const remito = bolsin.getRemitos()[0];
    expect(remito.getEstado()).toBeInstanceOf(EnBolsinEnviado);
  });

  it('persiste por cascada los estados creados con new() en los 4 flujos', async () => {
    const antes = await contarEstados();
    const bolsin = await gestor.registrarRecepcionDeBolsin({
      usuarioId: 1,
      bolsinId: 1,
      opciones: [
        { documentacionId: 1, opcion: 'aceptar' },
        { documentacionId: 2, opcion: 'faltante' },
        { documentacionId: 3, opcion: 'rechazar' },
        { documentacionId: 4, opcion: 'redirigir' },
      ],
    });
    expect(bolsin.getNombreEstadoActual()).toBe('RecibidoEnCMDestino');
    // 1 bolsín + 1 remito + 4 documentaciones: una fila nueva por cada new()
    expect(await contarEstados()).toBe(antes + 6);

    const releido = await ds
      .getRepository(Bolsin)
      .findOneByOrFail({ nroBolsin: 'B1' });
    expect(releido.estadoActual).toBeInstanceOf(RecibidoEnCMDestino);
    expect(releido.getRemitos()[0].getEstado()).toBeInstanceOf(
      RecibidoYAceptado,
    );
    const porDoc = new Map(
      releido
        .obtenerDocumentaciones()
        .map((d) => [d.numero, d.getEstadoActual()]),
    );
    expect(porDoc.get('D1')).toBeInstanceOf(RecibidaYAceptada);
    expect(porDoc.get('D2')).toBeInstanceOf(NoRecibida);
    expect(porDoc.get('D3')).toBeInstanceOf(RecibidaYRechazada);
    expect(porDoc.get('D4')).toBeInstanceOf(ParaRedirigir);

    const tipos = await ds.query(
      `select distinct tipo_estado from estado order by 1`,
    );
    expect(tipos.map((t: { tipo_estado: string }) => t.tipo_estado)).toEqual(
      expect.arrayContaining([
        'RecibidoEnCMDestino',
        'RecibidoYAceptado',
        'RecibidaYAceptada',
        'NoRecibida',
      ]),
    );
    // historial: un cambio de estado cerrado y uno vigente por bolsín
    const cambios = await ds
      .getRepository(CambioEstadoBolsin)
      .find({ order: { id: 'ASC' } });
    expect(cambios.map((c) => c.sosUltimo())).toEqual([false, true]);
  });

  it('si falla el guardado no queda nada a medias (transacción)', async () => {
    const antes = await contarEstados();
    // Fuerza un error al guardar las documentaciones, que se persisten al final
    await ds.query(
      `alter table documentacion add constraint solo_pendientes check (estado_actual_id <= 3)`,
    );
    await expect(
      gestor.registrarRecepcionDeBolsin({
        usuarioId: 1,
        bolsinId: 1,
        opciones: [{ documentacionId: 1, opcion: 'aceptar' }],
      }),
    ).rejects.toThrow();

    expect(await contarEstados()).toBe(antes);
    const bolsin = await ds
      .getRepository(Bolsin)
      .findOneByOrFail({ nroBolsin: 'B1' });
    expect(bolsin.sosEnviado()).toBe(true);
    expect(await ds.getRepository(CambioEstadoBolsin).count()).toBe(1);
  });
});
