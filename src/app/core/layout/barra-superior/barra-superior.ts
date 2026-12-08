import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Icono } from '../../../shared/ui/icono/icono';
import { NavegacionService } from '../../navegacion/navegacion.service';

const ESCRITORIO = '(min-width: 1024px)';

@Component({
  selector: 'app-barra-superior',
  imports: [Icono],
  templateUrl: './barra-superior.html',
  styleUrl: './barra-superior.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BarraSuperior {
  private readonly navegacion = inject(NavegacionService);

  protected alternarMenu(): void {
    this.navegacion.alternarMenu(window.matchMedia(ESCRITORIO).matches);
  }
}
