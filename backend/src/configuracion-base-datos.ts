import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions, TypeOrmOptionsFactory } from '@nestjs/typeorm';

/**
 * Construye la configuración de conexión a PostgreSQL a partir de las variables de
 * entorno (DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, DB_SYNCHRONIZE, DB_SSL).
 */
@Injectable()
export class ConfiguracionBaseDatos implements TypeOrmOptionsFactory {
  constructor(private readonly configuracion: ConfigService) {}

  createTypeOrmOptions(): TypeOrmModuleOptions {
    return {
      type: 'postgres',
      host: this.configuracion.get('DB_HOST', 'localhost'),
      port: this.configuracion.get<number>('DB_PORT', 5432),
      database: this.configuracion.get('DB_NAME', 'bolsines'),
      username: this.configuracion.get('DB_USER', 'postgres'),
      password: this.configuracion.get('DB_PASSWORD', 'postgres'),
      synchronize: this.configuracion.get('DB_SYNCHRONIZE', 'true') === 'true',
      ssl: this.configuracion.get('DB_SSL') === 'true' ? { rejectUnauthorized: false } : false,
      autoLoadEntities: true,
    };
  }
}
