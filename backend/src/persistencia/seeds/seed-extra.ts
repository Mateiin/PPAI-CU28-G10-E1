import { NestFactory } from '@nestjs/core';
import { AppModule } from '../../app.module';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AmbitoEstado, Estado } from '../../dominio/entities/estado.entity';
import { EnBolsinEnviado } from '../../dominio/entities/estados';
import { TipoDocumento } from '../../dominio/entities/tipo-documento.entity';
import { Empleado } from '../../dominio/entities/empleado.entity';
import { ComisionMedica } from '../../dominio/entities/comision-medica.entity';
import { Remito } from '../../dominio/entities/remito.entity';
import { DetalleRemito } from '../../dominio/entities/detalle-remito.entity';
import { Documentacion } from '../../dominio/entities/documentacion.entity';
import { Bolsin } from '../../dominio/entities/bolsin.entity';
import { CambioEstadoBolsin } from '../../dominio/entities/cambio-estado-bolsin.entity';
import { CambioEstadoDocumentacion } from '../../dominio/entities/cambio-estado-documentacion.entity';

class SemillaExtra {
  async ejecutar(): Promise<void> {
    const app = await NestFactory.createApplicationContext(AppModule);

    const estadoRepo: Repository<Estado> = app.get(getRepositoryToken(Estado));
    const tipoDocRepo: Repository<TipoDocumento> = app.get(getRepositoryToken(TipoDocumento));
    const empleadoRepo: Repository<Empleado> = app.get(getRepositoryToken(Empleado));
    const cmRepo: Repository<ComisionMedica> = app.get(getRepositoryToken(ComisionMedica));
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

    // Reutilizar estados iniciales EnBolsinEnviado por ámbito (creándolos si faltan)
    const estadoBolsinEnviado =
      (await estadoRepo.findOne({ where: { nombre: 'EnBolsinEnviado', ambito: AmbitoEstado.BOLSIN } })) ??
      (await estadoRepo.save(EnBolsinEnviado.new(AmbitoEstado.BOLSIN)));

    const estadoRemitoEnviado =
      (await estadoRepo.findOne({ where: { nombre: 'EnBolsinEnviado', ambito: AmbitoEstado.REMITO } })) ??
      (await estadoRepo.save(EnBolsinEnviado.new(AmbitoEstado.REMITO)));

    const estadoDocEnviado =
      (await estadoRepo.findOne({ where: { nombre: 'EnBolsinEnviado', ambito: AmbitoEstado.DOCUMENTACION } })) ??
      (await estadoRepo.save(EnBolsinEnviado.new(AmbitoEstado.DOCUMENTACION)));

    const tipoExpediente = await tipoDocRepo.findOneOrFail({ where: { nombre: 'Expediente' } });
    const tipoEstudioMedico = await tipoDocRepo.findOneOrFail({ where: { nombre: 'EstudioMedico' } });
    const cmOrigen = await cmRepo.findOneOrFail({ where: { codigo: 'CMC-001' } });
    const cmDestino = await cmRepo.findOneOrFail({ where: { codigo: 'CMJ-002' } });
    const empleado = await empleadoRepo.findOneOrFail({ where: { id: 1 } });

    const suffix = Date.now();

    const doc1 = await docRepo.save(
      docRepo.create({
        numero: `DOC-A${suffix}`,
        asunto: 'Expediente de prueba correcta',
        tipoDocumento: tipoExpediente,
        estadoActual: estadoDocEnviado,
        cEstadosDocumento: [],
      }),
    );
    const doc2 = await docRepo.save(
      docRepo.create({
        numero: `DOC-B${suffix}`,
        asunto: 'Estudio médico completo',
        tipoDocumento: tipoEstudioMedico,
        estadoActual: estadoDocEnviado,
        cEstadosDocumento: [],
      }),
    );
    const doc3 = await docRepo.save(
      docRepo.create({
        numero: `DOC-C${suffix}`,
        asunto: 'Expediente con hojas faltantes',
        tipoDocumento: tipoExpediente,
        estadoActual: estadoDocEnviado,
        cEstadosDocumento: [],
      }),
    );
    const doc4 = await docRepo.save(
      docRepo.create({
        numero: `DOC-D${suffix}`,
        asunto: 'Expediente destino incorrecto',
        tipoDocumento: tipoExpediente,
        estadoActual: estadoDocEnviado,
        cEstadosDocumento: [],
      }),
    );

    for (const doc of [doc1, doc2, doc3, doc4]) {
      await ctrlDocRepo.save(CambioEstadoDocumentacion.new(estadoDocEnviado, new Date(), doc));
    }

    const remito = await remitoRepo.save(
      remitoRepo.create({
        numero: `REM-${suffix}`,
        fecha: new Date(),
        estado: estadoRemitoEnviado,
      }),
    );
    for (const doc of [doc1, doc2, doc3, doc4]) {
      await detalleRemitoRepo.save(
        detalleRemitoRepo.create({ nombre: doc.getNumero(), remito, documentacion: doc }),
      );
    }

    const bolsin = await bolsinRepo.save(
      bolsinRepo.create({
        nroBolsin: `BOL-${suffix}`,
        fecha: new Date(),
        peso: 1.8,
        nroPrecinto: `PREC-${suffix}`,
        origen: cmOrigen,
        destino: cmDestino,
        estadoActual: estadoBolsinEnviado,
        cEstadosBolsin: [],
      }),
    );

    remito.bolsin = bolsin;
    await remitoRepo.save(remito);

    await ctrlBolsinRepo.save(
      CambioEstadoBolsin.new(estadoBolsinEnviado, new Date(), bolsin, empleado),
    );

    console.log(`Bolsín extra creado: ${bolsin.getNroBolsin()} — listo para recepcionar.`);
    await app.close();
  }

  async correr(): Promise<void> {
    try {
      await this.ejecutar();
    } catch (err) {
      console.error('Error:', err);
      process.exit(1);
    }
  }
}

void new SemillaExtra().correr();
