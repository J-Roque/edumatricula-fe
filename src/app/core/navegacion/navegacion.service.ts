import { Injectable, computed, inject, signal } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { MENU_POR_ROL } from './menu';

@Injectable({ providedIn: 'root' })
export class NavegacionService {
  private readonly auth = inject(AuthService);
  private readonly menuAngosto = signal(false);
  private readonly panelAbierto = signal(false);

  readonly opciones = computed(() => {
    const rol = this.auth.rol();
    return rol ? MENU_POR_ROL[rol] : [];
  });
  readonly angosto = this.menuAngosto.asReadonly();
  readonly abierto = this.panelAbierto.asReadonly();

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
