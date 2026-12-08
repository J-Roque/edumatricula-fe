import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Envoltorio de un control de formulario: etiqueta, ayuda y mensaje de error.
 * <pre>
 * &lt;app-campo etiqueta="DNI" para="dni" [error]="errorDni()"&gt;
 *   &lt;input id="dni" class="control" formControlName="dni" /&gt;
 * &lt;/app-campo&gt;
 * </pre>
 * El error puede venir de la validación del formulario o del campo "errores" de la API (respuesta 400).
 */
@Component({
  selector: 'app-campo',
  templateUrl: './campo.html',
  styleUrl: './campo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Campo {
  readonly etiqueta = input.required<string>();
  readonly para = input.required<string>();
  readonly ayuda = input<string>();
  readonly error = input<string | null>();
  readonly obligatorio = input(false);
}
