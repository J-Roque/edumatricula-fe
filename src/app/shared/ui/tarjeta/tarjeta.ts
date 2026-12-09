import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Bloque con borde, título y subtítulo opcionales.
 * <pre>
 * &lt;app-tarjeta titulo="Últimas matrículas" subtitulo="Periodo 2026-II"&gt;
 *   &lt;a tarjeta-acciones routerLink="..."&gt;Ver todas&lt;/a&gt;
 *   ...contenido...
 *   &lt;div tarjeta-pie&gt;...pie opcional...&lt;/div&gt;
 * &lt;/app-tarjeta&gt;
 * </pre>
 */
@Component({
  selector: 'app-tarjeta',
  templateUrl: './tarjeta.html',
  styleUrl: './tarjeta.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Tarjeta {
  readonly titulo = input<string>();
  readonly subtitulo = input<string>();
}
