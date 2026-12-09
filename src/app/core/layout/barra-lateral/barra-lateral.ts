import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icono } from '../../../shared/ui/icono/icono';
import { AuthService } from '../../auth/auth.service';
import { NOMBRE_ROL } from '../../modelos/rol';
import { NavegacionService } from '../../navegacion/navegacion.service';

@Component({
  selector: 'app-barra-lateral',
  imports: [RouterLink, RouterLinkActive, Icono],
  templateUrl: './barra-lateral.html',
  styleUrl: './barra-lateral.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.angosto]': 'angosto()' },
})
export class BarraLateral {
  private readonly auth = inject(AuthService);
  protected readonly navegacion = inject(NavegacionService);
  readonly angosto = input(false);

  protected readonly correo = computed(() => this.auth.sesion()?.correo ?? '');
  protected readonly rolActual = computed(() => {
    const rol = this.auth.rol();
    return rol ? NOMBRE_ROL[rol] : '';
  });
  protected readonly iniciales = computed(() => this.correo().slice(0, 2).toUpperCase());

  protected salir(): void {
    this.navegacion.cerrarMenu();
    this.auth.cerrarSesion();
  }
}
