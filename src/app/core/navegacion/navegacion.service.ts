import { Injectable, computed, signal } from '@angular/core';
import { Rol } from '../modelos/rol';
import { MENU_POR_ROL } from './menu';

/**
 * Estado de la navegación: el rol con el que se arma el menú, si el menú de escritorio va angosto
 * (solo íconos) y si el panel del menú está abierto en pantallas pequeñas.
 *
 * Por ahora el rol se elige a mano (selector de la barra superior, solo en desarrollo).
 * La tarea T02 lo debe tomar del token JWT al iniciar sesión, llamando a usarRol().
 */
@Injectable({ providedIn: 'root' })
export class NavegacionService {
  private readonly rolActual = signal<Rol>('SECRETARIA');
  private readonly menuAngosto = signal(false);
  private readonly panelAbierto = signal(false);

  readonly rol = this.rolActual.asReadonly();
  readonly opciones = computed(() => MENU_POR_ROL[this.rolActual()]);
  readonly angosto = this.menuAngosto.asReadonly();
  readonly abierto = this.panelAbierto.asReadonly();

  usarRol(rol: Rol): void {
    this.rolActual.set(rol);
  }

  /** En escritorio cambia entre menú ancho y angosto; en pantallas pequeñas abre o cierra el panel. */
  alternarMenu(esEscritorio: boolean): void {
    if (esEscritorio) {
      this.menuAngosto.update((angosto) => !angosto);
    } else {
      this.panelAbierto.update((abierto) => !abierto);
    }
  }

  cerrarMenu(): void {
    this.panelAbierto.set(false);
  }
}
