import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/** Se muestra cuando la dirección no coincide con ninguna ruta. */
@Component({
  selector: 'app-no-encontrada',
  imports: [RouterLink],
  template: `
    <main class="no-encontrada">
      <p class="no-encontrada__codigo">404</p>
      <h1>No encontramos esta página</h1>
      <p class="no-encontrada__texto">Revisa la dirección o vuelve al inicio.</p>
      <a class="boton boton--primario" routerLink="/inicio">Ir al inicio</a>
    </main>
  `,
  styles: `
    .no-encontrada {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: var(--espacio-3);
      min-height: 100vh;
      padding: var(--espacio-6);
      text-align: center;
    }

    .no-encontrada__codigo {
      color: var(--primario);
      font-size: 4rem;
      font-weight: var(--peso-fuerte);
      line-height: 1;
    }

    .no-encontrada__texto {
      margin-bottom: var(--espacio-3);
      color: var(--texto-suave);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NoEncontrada {}
