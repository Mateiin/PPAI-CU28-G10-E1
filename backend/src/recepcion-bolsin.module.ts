import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { Bolsin } from './dominio/entities/bolsin.entity';
import { Documentacion } from './dominio/entities/documentacion.entity';
import { Remito } from './dominio/entities/remito.entity';
import { DetalleRemito } from './dominio/entities/detalle-remito.entity';
import { Empleado } from './dominio/entities/empleado.entity';
import { Usuario } from './dominio/entities/usuario.entity';
import { Sesion } from './dominio/entities/sesion.entity';
import { TipoDocumento } from './dominio/entities/tipo-documento.entity';
import { ComisionMedica } from './dominio/entities/comision-medica.entity';
import { Estado } from './dominio/entities/estado.entity';
import { ESTADOS_CONCRETOS } from './dominio/entities/estados';
import { CambioEstadoBolsin } from './dominio/entities/cambio-estado-bolsin.entity';
import { CambioEstadoDocumentacion } from './dominio/entities/cambio-estado-documentacion.entity';

import { RecepcionBolsinController } from './presentacion/controllers/recepcion-bolsin.controller';
import { RecepcionBolsinMapper } from './presentacion/mappers/recepcion-bolsin.mapper';
import { GestorRegRecepBolsin } from './negocio/gestor-reg-recep-bolsin.service';
import { RecepcionBolsinRepository } from './persistencia/repositories/recepcion-bolsin.repository';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Bolsin,
      Documentacion,
      Remito,
      DetalleRemito,
      Empleado,
      Usuario,
      Sesion,
      TipoDocumento,
      ComisionMedica,
      Estado,
      ...ESTADOS_CONCRETOS,
      CambioEstadoBolsin,
      CambioEstadoDocumentacion,
    ]),
  ],
  controllers: [RecepcionBolsinController],
  providers: [RecepcionBolsinRepository, GestorRegRecepBolsin, RecepcionBolsinMapper],
})
export class RecepcionBolsinModule {}
