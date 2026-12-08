import { provideHttpClient, withFetch } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { TitleStrategy, provideRouter, withComponentInputBinding } from '@angular/router';
import { routes } from './app.routes';
import { TituloStrategy } from './core/navegacion/titulo.strategy';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // withComponentInputBinding: los datos de la ruta llegan a los input() del componente.
    provideRouter(routes, withComponentInputBinding()),
    // Los interceptores (token JWT y errores) se agregan aquí en la tarea T02.
    provideHttpClient(withFetch()),
    { provide: TitleStrategy, useClass: TituloStrategy },
  ],
};
