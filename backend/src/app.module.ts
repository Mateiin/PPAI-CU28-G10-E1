import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RecepcionBolsinModule } from './recepcion-bolsin.module';
import { ConfiguracionBaseDatos } from './configuracion-base-datos';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useClass: ConfiguracionBaseDatos,
    }),
    RecepcionBolsinModule,
  ],
})
export class AppModule {}
