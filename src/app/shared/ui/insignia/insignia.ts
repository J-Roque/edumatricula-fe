import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type TonoInsignia = 'exito' | 'aviso' | 'peligro' | 'info' | 'neutro';

/**
 * Etiqueta corta de estado. Uso: <app-insignia tono="exito">MATRICULADA</app-insignia>
 * Sugerencia de tonos: exito = aprobado o matriculado, peligro = desaprobado o retirado,
 * aviso = pendiente o en curso, info = datos informativos, neutro = sin estado.
 */
@Component({
  selector: 'app-insignia',
  template: '<ng-content />',
  styleUrl: './insignia.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"tono-" + tono()' },
})
export class Insignia {
  readonly tono = input<TonoInsignia>('neutro');
}
