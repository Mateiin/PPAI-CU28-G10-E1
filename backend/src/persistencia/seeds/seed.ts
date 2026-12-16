import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app.module';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { ComisionMedica } from '../../dominio/entities/comision-medica.entity';
import { Estado, AmbitoEstado } from '../../dominio/entities/estado.entity';
import {
  EnBolsinEnviado,
  RecibidoEnCMDestino,
  RecibidoYAceptado,
  RecibidaYAceptada,
  NoRecibida,
  RecibidaYRechazada,
  ParaRedirigir,
  Preparado,
  EnBolsinSaliente,
  Registrada,
  EnRemito,
  DeBaja,
} from '../../dominio/entities/estados';
import { TipoDocumento } from '../../dominio/entities/tipo-documento.entity';
import { Empleado } from '../../dominio/entities/empleado.entity';
import { Usuario } from '../../dominio/entities/usuario.entity';
import { Sesion } from '../../dominio/entities/sesion.entity';
import { Remito } from '../../dominio/entities/remito.entity';
import { DetalleRemito } from '../../dominio/entities/detalle-remito.entity';
import { Documentacion } from '../../dominio/entities/documentacion.entity';
import { Bolsin } from '../../dominio/entities/bolsin.entity';
import { CambioEstadoBolsin } from '../../dominio/entities/cambio-estado-bolsin.entity';
import { CambioEstadoDocumentacion } from '../../dominio/entities/cambio-estado-documentacion.entity';

class Semilla {
  async ejecutar(): Promise<void> {
    const app = await NestFactory.createApplicationContext(AppModule);

    // SEED_RESET=true borra y recrea el esquema (necesario al migrar a STI: agrega estado.tipo_estado)
    if (process.env.SEED_RESET === 'true') {
      await app.get(DataSource).synchronize(true);
    }

    const cmRepo: Repository<ComisionMedica> = app.get(getRepositoryToken(ComisionMedica));
    const estadoRepo: Repository<Estado> = app.get(getRepositoryToken(Estado));
    const tipoDocRepo: Repository<TipoDocumento> = app.get(getRepositoryToken(TipoDocumento));
    const empleadoRepo: Repository<Empleado> = app.get(getRepositoryToken(Empleado));
    const usuarioRepo: Repository<Usuario> = app.get(getRepositoryToken(Usuario));
    const sesionRepo: Repository<Sesion> = app.get(getRepositoryToken(Sesion));
    const remitoRepo: Repository<Remito> = app.get(getRepositoryToken(Remito));
    const detalleRemitoRepo: Repository<DetalleRemito> = app.get(getRepositoryToken(DetalleRemito));
    const docRepo: Repository<Documentacion> = app.get(getRepositoryToken(Documentacion));
    const bolsinRepo: Repository<Bolsin> = app.get(getRepositoryToken(Bolsin));
    const ctrlBolsinRepo: Repository<CambioEstadoBolsin> = app.get(
      getRepositoryToken(CambioEstadoBolsin),
    );
    const ctrlDocRepo: Repository<CambioEstadoDocumentacion> = app.get(
      getRepositoryToken(CambioEstadoDocumentacion),
    );

    // ── Estados concretos (Patrón State con STI) ────────────────────────────
    const estadoBolsinEnBolsinEnviado = EnBolsinEnviado.new(AmbitoEstado.BOLSIN);
    const estadoRemitoEnBolsinEnviado = EnBolsinEnviado.new(AmbitoEstado.REMITO);
    const estadoDocEnBolsinEnviado = EnBolsinEnviado.new(AmbitoEstado.DOCUMENTACION);

    await estadoRepo.save([
      // Bolsín
      Preparado.new(),
      EnBolsinSaliente.new(AmbitoEstado.BOLSIN),
      estadoBolsinEnBolsinEnviado,
      RecibidoEnCMDestino.new(),
      // Remito
      estadoRemitoEnBolsinEnviado,
      RecibidoYAceptado.new(),
      // Documentación
      Registrada.new(),
      EnRemito.new(),
      EnBolsinSaliente.new(AmbitoEstado.DOCUMENTACION),
      estadoDocEnBolsinEnviado,
      NoRecibida.new(),
      RecibidaYRechazada.new(),
      RecibidaYAceptada.new(),
      ParaRedirigir.new(),
      DeBaja.new(),
    ]);

    // ── Comisiones Médicas ───────────────────────────────────────────────────
    const cmOrigen = await cmRepo.save(
      cmRepo.create({ nombre: 'CM Central', codigo: 'CMC-001', email: 'central@hospital.com', telefono: '0351-111111' }),
    );
    const cmDestino = await cmRepo.save(
      cmRepo.create({ nombre: 'CM Villa María', codigo: 'CMJ-002', email: 'villamaría@hospital.com', telefono: '0353-222222' }),
    );

    // ── Empleado + Usuario + Sesión activa ──────────────────────────────────
    const empleado = await empleadoRepo.save(
      empleadoRepo.create({ nombre: 'Ana', apellido: 'González', email: 'ana@hospital.com', cmAsignada: cmDestino }),
    );
    const usuario = await usuarioRepo.save(
      usuarioRepo.create({ nombreUsuario: 'ana.gonzalez', hashPassword: '1234', empleado }),
    );
    await sesionRepo.save(
      sesionRepo.create({ fechaHoraInicio: new Date(), fechaHoraFin: null, usuario }),
    );

    // ── Tipos de documento ──────────────────────────────────────────────────
    const tipoExpediente = await tipoDocRepo.save(
      tipoDocRepo.create({ nombre: 'Expediente', descripcion: 'Expediente administrativo' }),
    );
    const tipoEstudioMedico = await tipoDocRepo.save(
      tipoDocRepo.create({ nombre: 'EstudioMedico', descripcion: 'Estudio médico' }),
    );

    // ── Documentaciones en estado inicial EnBolsinEnviado ───────────────────
    const doc1 = await docRepo.save(
      docRepo.create({
        numero: 'DOC-001',
        asunto: 'Expediente 123 - correcta',
        tipoDocumento: tipoExpediente,
        estadoActual: estadoDocEnBolsinEnviado,
        cEstadosDocumento: [],
      }),
    );
    const doc2 = await docRepo.save(
      docRepo.create({
        numero: 'DOC-002',
        asunto: 'Estudio médico completo',
        tipoDocumento: tipoEstudioMedico,
        estadoActual: estadoDocEnBolsinEnviado,
        cEstadosDocumento: [],
      }),
    );
    const doc3 = await docRepo.save(
      docRepo.create({
        numero: 'DOC-003',
        asunto: 'Expediente con hojas faltantes',
        tipoDocumento: tipoExpediente,
        estadoActual: estadoDocEnBolsinEnviado,
        cEstadosDocumento: [],
      }),
    );
    const doc4 = await docRepo.save(
      docRepo.create({
        numero: 'DOC-004',
        asunto: 'Expediente destino incorrecto',
        tipoDocumento: tipoExpediente,
        estadoActual: estadoDocEnBolsinEnviado,
        cEstadosDocumento: [],
      }),
    );

    for (const doc of [doc1, doc2, doc3, doc4]) {
      await ctrlDocRepo.save(
        CambioEstadoDocumentacion.new(estadoDocEnBolsinEnviado, new Date('2026-06-21T10:00:00'), doc),
      );
    }

    // ── Remito en estado inicial EnBolsinEnviado + DetalleRemito ────────────
    const remito = await remitoRepo.save(
      remitoRepo.create({
        numero: 'REM-001',
        fecha: new Date('2026-06-21'),
        estado: estadoRemitoEnBolsinEnviado,
      }),
    );
    for (const doc of [doc1, doc2, doc3, doc4]) {
      await detalleRemitoRepo.save(
        detalleRemitoRepo.create({ nombre: doc.getNumero(), remito, documentacion: doc }),
      );
    }

    // ── Bolsín en estado inicial EnBolsinEnviado ────────────────────────────
    const bolsin = await bolsinRepo.save(
      bolsinRepo.create({
        nroBolsin: 'BOL-001',
        fecha: new Date('2026-06-21'),
        peso: 2.5,
        nroPrecinto: 'PREC-001',
        origen: cmOrigen,
        destino: cmDestino,
        estadoActual: estadoBolsinEnBolsinEnviado,
        cEstadosBolsin: [],
      }),
    );

    remito.bolsin = bolsin;
    await remitoRepo.save(remito);

    await ctrlBolsinRepo.save(
      CambioEstadoBolsin.new(
        estadoBolsinEnBolsinEnviado,
        new Date('2026-06-21T08:00:00'),
        bolsin,
        empleado,
      ),
    );

    console.log(`Seed completado (Patrón State STI).
  - Usuario: ana.gonzalez (id: ${usuario.getId()})
  - Bolsín: BOL-001 (id: ${bolsin.getId()}) — estadoActual: EnBolsinEnviado
  - Remito: REM-001 — estado: EnBolsinEnviado
  - 4 documentaciones en estadoActual: EnBolsinEnviado`);

    await app.close();
  }

  async correr(): Promise<void> {
    try {
      await this.ejecutar();
    } catch (err) {
      console.error('Error en seed:', err);
      process.exit(1);
    }
  }
}

void new Semilla().correr();
