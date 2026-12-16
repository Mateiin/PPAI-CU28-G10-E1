import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

class Aplicacion {
  async iniciar(): Promise<void> {
    const app = await NestFactory.create(AppModule);

    app.enableCors({ origin: 'http://localhost:4200' });
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));

    const port = process.env.PORT ?? 3000;
    await app.listen(port);
    console.log(`Backend escuchando en http://localhost:${port}`);
  }
}

void new Aplicacion().iniciar();
