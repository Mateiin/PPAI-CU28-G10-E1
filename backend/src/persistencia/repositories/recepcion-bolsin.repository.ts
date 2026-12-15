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

  async guardarEstado(estado: Estado): Promise<Estado> {
    if (estado.getId()) return estado;
    return this.estadoRepo.save(estado);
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

  // ── Persistencia integral de recepción (STI) ────────────────────────────

  async guardarRecepcion(
    bolsin: Bolsin,
    remitos: Remito[],
    documentaciones: Documentacion[],
  ): Promise<void> {
    const estadoBolsin = bolsin.getEstadoActual();
    if (estadoBolsin) {
      await this.guardarEstado(estadoBolsin);
    }

    for (const remito of remitos) {
      const estadoRemito = remito.getEstado();
      if (estadoRemito) {
        await this.guardarEstado(estadoRemito);
      }
    }

    for (const doc of documentaciones) {
      const estadoDoc = doc.getEstadoActual();
      if (estadoDoc) {
        await this.guardarEstado(estadoDoc);
      }
    }

    await this.guardarBolsin(bolsin);
    for (const remito of remitos) {
      await this.guardarRemito(remito);
    }
    for (const doc of documentaciones) {
      await this.guardarDocumentacion(doc);
    }
  }
}
