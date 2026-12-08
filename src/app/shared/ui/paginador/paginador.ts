import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { Icono } from '../icono/icono';

/**
 * Paginación para tablas, como la barra de InvCrm: resumen a la izquierda y
 * "página X de Y" con anterior y siguiente a la derecha. La página empieza en 1.
 * Uso: <app-paginador [total]="estudiantes().length" [(pagina)]="pagina" [tamano]="10" />
 */
@Component({
  selector: 'app-paginador',
  imports: [Icono],
  templateUrl: './paginador.html',
  styleUrl: './paginador.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Paginador {
  readonly total = input.required<number>();
  readonly tamano = input(10);
  readonly pagina = model(1);

  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.total() / this.tamano())));
  readonly desde = computed(() => (this.total() === 0 ? 0 : (this.pagina() - 1) * this.tamano() + 1));
  readonly hasta = computed(() => Math.min(this.pagina() * this.tamano(), this.total()));


  irA(pagina: number): void {
    if (pagina >= 1 && pagina <= this.totalPaginas()) {
      this.pagina.set(pagina);
    }
  }
}
