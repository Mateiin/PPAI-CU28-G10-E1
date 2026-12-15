import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Bolsin } from '../../dominio/entities/bolsin.entity';
import { Remito } from '../../dominio/entities/remito.entity';
import { Documentacion } from '../../dominio/entities/documentacion.entity';
import { Sesion } from '../../dominio/entities/sesion.entity';
import { Estado } from '../../dominio/entities/estado.entity';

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

    @InjectRepository(Estado)
    private readonly estadoRepo: Repository<Estado>,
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
        cEstadosBolsin: { estado: true },
        destino: true,
        origen: true,
        remitos: {
          estado: true,
          detallesRemito: {
            documentacion: {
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

  // ── Remito ──────────────────────────────────────────────────────────────

  async guardarRemito(remito: Remito): Promise<Remito> {
    return this.remitoRepo.save(remito);
  }

  // ── Documentación ───────────────────────────────────────────────────────

  async guardarDocumentacion(doc: Documentacion): Promise<Documentacion> {
    return this.documentacionRepo.save(doc);
  }

  // ── Estado ──────────────────────────────────────────────────────────────

  async buscarTodosEstados(): Promise<Estado[]> {
    return this.estadoRepo.find();
  }

  // ── Persistencia integral de recepción ──────────────────────────────────

  async guardarRecepcion(
    bolsin: Bolsin,
    remitos: Remito[],
    documentaciones: Documentacion[],
  ): Promise<void> {
    await this.guardarBolsin(bolsin);
    for (const remito of remitos) {
      await this.guardarRemito(remito);
    }
    for (const doc of documentaciones) {
      await this.guardarDocumentacion(doc);
    }
  }
}
