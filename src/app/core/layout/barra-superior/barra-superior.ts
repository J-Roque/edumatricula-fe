import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { environment } from '../../../../environments/environment';
import { Icono } from '../../../shared/ui/icono/icono';
import { NOMBRE_ROL, Rol } from '../../modelos/rol';
import { NavegacionService } from '../../navegacion/navegacion.service';

/** Ancho desde el que el menú queda fijo a la izquierda (igual que el corte de layout.scss). */
const ESCRITORIO = '(min-width: 1024px)';

/**
 * Barra superior: botón del menú y acciones a la derecha.
 * El selector "Ver como" solo aparece en desarrollo, para revisar el menú de cada rol
 * mientras no exista el inicio de sesión (T02).
 */
@Component({
  selector: 'app-barra-superior',
  imports: [Icono],
  templateUrl: './barra-superior.html',
  styleUrl: './barra-superior.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarraSuperior {
  protected readonly navegacion = inject(NavegacionService);
  protected readonly enDesarrollo = !environment.production;
  protected readonly roles = Object.keys(NOMBRE_ROL) as Rol[];
  protected readonly nombreRol = NOMBRE_ROL;

  protected alternarMenu(): void {
    this.navegacion.alternarMenu(window.matchMedia(ESCRITORIO).matches);
  }

  protected cambiarRol(evento: Event): void {
    this.navegacion.usarRol((evento.target as HTMLSelectElement).value as Rol);
  }
}
