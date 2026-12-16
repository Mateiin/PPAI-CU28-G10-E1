import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { Bolsin } from '../../dominio/entities/bolsin.entity';
import { Remito } from '../../dominio/entities/remito.entity';
import { Documentacion } from '../../dominio/entities/documentacion.entity';
import { Sesion } from '../../dominio/entities/sesion.entity';

@Injectable()
export class RecepcionBolsinRepository {
  constructor(
    @InjectRepository(Bolsin)
    private readonly bolsinRepo: Repository<Bolsin>,

    @InjectRepository(Remito)
    private readonly remitoRepo: Repository<Remito>,

    @InjectRepository(Documentacion)
    private readonly documentacionRepo: Repository<Documentacion>,

    @InjectRepository(Sesion)
    private readonly sesionRepo: Repository<Sesion>,

    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  // ── Sesión ──────────────────────────────────────────────────────────────

  async buscarSesionesPorUsuario(usuarioId: number): Promise<Sesion[]> {
    return this.sesionRepo.find({
      where: { usuario: { id: usuarioId } },
      relations: { usuario: { empleado: { cmAsignada: true } } },
    });
  }

  // ── Bolsín ──────────────────────────────────────────────────────────────

  async buscarTodosBolsines(): Promise<Bolsin[]> {
    return this.bolsinRepo.find({
      relations: {
        estadoActual: true,
        cEstadosBolsin: { estado: true },
        destino: true,
        origen: true,
        remitos: {
          estado: true,
          detallesRemito: {
            documentacion: {
              estadoActual: true,
              cEstadosDocumento: { estado: true },
              tipoDocumento: true,
            },
          },
        },
      },
    });
  }

  async guardarBolsin(bolsin: Bolsin): Promise<Bolsin> {
    return this.bolsinRepo.save(bolsin);
  }

  async guardarRemito(remito: Remito): Promise<Remito> {
    return this.remitoRepo.save(remito);
  }

  async guardarDocumentacion(doc: Documentacion): Promise<Documentacion> {
    return this.documentacionRepo.save(doc);
  }

  // ── Persistencia integral de recepción (STI + cascada) ──────────────────
  //
  // Los estados nuevos (new RecibidoEnCMDestino(), new RecibidoYAceptado(), ...)
  // cuelgan de bolsín, remitos, documentaciones y sus cambios de estado con
  // cascade: ['insert']; al guardar esas entidades TypeORM inserta la fila de
  // `estado` (con su tipo_estado) antes que la entidad que la referencia.
  // Todo se guarda en una única transacción: o se registra la recepción
  // completa o no se registra nada.

  async guardarRecepcion(
    bolsin: Bolsin,
    remitos: Remito[],
    documentaciones: Documentacion[],
  ): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      await queryRunner.manager.save(bolsin);
      await queryRunner.manager.save(remitos);
      await queryRunner.manager.save(documentaciones);
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
