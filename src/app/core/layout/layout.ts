import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavegacionService } from '../navegacion/navegacion.service';
import { BarraLateral } from './barra-lateral/barra-lateral';
import { BarraSuperior } from './barra-superior/barra-superior';

/** Marco de las pantallas internas: menú lateral, barra superior y el contenido de la ruta. */
@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, BarraLateral, BarraSuperior],
  templateUrl: './layout.html',
  styleUrl: './layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Layout {
  protected readonly navegacion = inject(NavegacionService);
}
