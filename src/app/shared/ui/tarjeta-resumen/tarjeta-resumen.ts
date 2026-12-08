import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icono, NombreIcono } from '../icono/icono';

export type ColorResumen = 'verde' | 'azul' | 'violeta' | 'naranja';

/**
 * Indicador principal con color propio, como los del inicio de InvCrm:
 * etiqueta, valor grande, ícono en pastilla y un detalle opcional resaltado.
 * Uso: <app-tarjeta-resumen etiqueta="Matriculados" valor="1 248" icono="usuarios" color="verde"
 *        resaltado="+8,4 %" detalle="vs periodo anterior" />
 */
@Component({
  selector: 'app-tarjeta-resumen',
  imports: [Icono],
  templateUrl: './tarjeta-resumen.html',
  styleUrl: './tarjeta-resumen.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': '"color-" + color()' },
})
export class TarjetaResumen {
  readonly etiqueta = input.required<string>();
  readonly valor = input.required<string | number>();
  readonly icono = input.required<NombreIcono>();
  readonly color = input<ColorResumen>('verde');
  /** Dato corto en pastilla (por ejemplo "+8,4 %"). */
  readonly resaltado = input<string>();
  /** Texto que acompaña al resaltado (por ejemplo "vs periodo anterior"). */
  readonly detalle = input<string>();
}
