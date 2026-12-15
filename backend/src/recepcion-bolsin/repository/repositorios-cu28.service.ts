import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Bolsin } from '../entities/bolsin.entity';
import { Remito } from '../entities/remito.entity';
import { Documentacion } from '../entities/documentacion.entity';
import { DetalleRemito } from '../entities/detalle-remito.entity';
import { Sesion } from '../entities/sesion.entity';
import { Estado } from '../entities/estado.entity';
import { Empleado } from '../entities/empleado.entity';
import { Usuario } from '../entities/usuario.entity';
import { TipoDocumento } from '../entities/tipo-documento.entity';
import { ComisionMedica } from '../entities/comision-medica.entity';
import { CambioEstadoBolsin } from '../entities/control-estado-bolsin.entity';
import { CambioEstadoDocumentacion } from '../entities/control-estado-documentacion.entity';

@Injectable()
export class RepositoriosCU28 {
  constructor(
    @InjectRepository(Bolsin)
    private readonly bolsinRepo: Repository<Bolsin>,

    @InjectRepository(Remito)
    private readonly remitoRepo: Repository<Remito>,

    @InjectRepository(Documentacion)
    private readonly documentacionRepo: Repository<Documentacion>,

    @InjectRepository(DetalleRemito)
    private readonly detalleRemitoRepo: Repository<DetalleRemito>,

    @InjectRepository(Sesion)
    private readonly sesionRepo: Repository<Sesion>,

    @InjectRepository(Estado)
    private readonly estadoRepo: Repository<Estado>,

    @InjectRepository(Empleado)
    private readonly empleadoRepo: Repository<Empleado>,

    @InjectRepository(Usuario)
    private readonly usuarioRepo: Repository<Usuario>,

    @InjectRepository(TipoDocumento)
    private readonly tipoDocumentoRepo: Repository<TipoDocumento>,

    @InjectRepository(ComisionMedica)
    private readonly comisionMedicaRepo: Repository<ComisionMedica>,

    @InjectRepository(CambioEstadoBolsin)
    private readonly cambioEstadoBolsinRepo: Repository<CambioEstadoBolsin>,

    @InjectRepository(CambioEstadoDocumentacion)
    private readonly cambioEstadoDocumentacionRepo: Repository<CambioEstadoDocumentacion>,
  ) {}

  // ── Sesion ──────────────────────────────────────────────────────────────

  async buscarSesionesPorUsuario(usuarioId: number): Promise<Sesion[]> {
    return this.sesionRepo.find({
      where: { usuario: { id: usuarioId } },
      relations: { usuario: { empleado: { cmAsignada: true } } },
    });
  }

  // ── Bolsin ──────────────────────────────────────────────────────────────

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
              detallesRemito: true,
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

  // ── Documentacion ────────────────────────────────────────────────────────

  async guardarDocumentacion(doc: Documentacion): Promise<Documentacion> {
    return this.documentacionRepo.save(doc);
  }

  // ── Estado ───────────────────────────────────────────────────────────────

  async buscarTodosEstados(): Promise<Estado[]> {
    return this.estadoRepo.find();
  }
}
