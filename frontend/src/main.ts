import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

class ArranqueAplicacion {
  async iniciar(): Promise<void> {
    try {
      await bootstrapApplication(App, appConfig);
    } catch (err) {
      console.error(err);
    }
  }
}

void new ArranqueAplicacion().iniciar();
