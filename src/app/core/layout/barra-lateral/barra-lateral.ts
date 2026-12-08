import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icono } from '../../../shared/ui/icono/icono';
import { NOMBRE_ROL } from '../../modelos/rol';
import { NavegacionService } from '../../navegacion/navegacion.service';

/**
 * Menú lateral con las opciones del rol actual, al estilo de InvCrm: bloque gris con el logo,
 * las opciones (la activa en verde) y el usuario al pie.
 * Angosto muestra solo los íconos y el nombre aparece al pasar el mouse.
 */
@Component({
  selector: 'app-barra-lateral',
  imports: [RouterLink, RouterLinkActive, Icono],
  templateUrl: './barra-lateral.html',
  styleUrl: './barra-lateral.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.angosto]': 'angosto()' },
})
export class BarraLateral {
  protected readonly navegacion = inject(NavegacionService);
  readonly angosto = input(false);
  protected readonly rolActual = computed(() => NOMBRE_ROL[this.navegacion.rol()]);
}
