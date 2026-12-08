import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Icono } from '../icono/icono';

let siguienteId = 0;

/**
 * Diálogo modal para confirmar una acción (por ejemplo, el retiro de un curso en T17).
 * Usa el elemento nativo &lt;dialog&gt;: atrapa el foco y se cierra con Escape.
 * <pre>
 * &lt;app-dialogo-confirmacion
 *   [abierto]="confirmandoRetiro()"
 *   titulo="Retirar curso"
 *   mensaje="Se liberará tu cupo en la sección. ¿Deseas continuar?"
 *   textoConfirmar="Retirarme"
 *   [peligroso]="true"
 *   (confirmado)="retirar()"
 *   (cancelado)="confirmandoRetiro.set(false)" /&gt;
 * </pre>
 */
@Component({
  selector: 'app-dialogo-confirmacion',
  imports: [Icono],
  templateUrl: './dialogo-confirmacion.html',
  styleUrl: './dialogo-confirmacion.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogoConfirmacion {
  readonly abierto = input(false);
  readonly titulo = input.required<string>();
  readonly mensaje = input.required<string>();
  readonly textoConfirmar = input('Confirmar');
  readonly textoCancelar = input('Cancelar');
  readonly peligroso = input(false);

  /** Identificador único para enlazar el título y el mensaje con el diálogo (accesibilidad). */
  protected readonly id = `dialogo-${++siguienteId}`;

  readonly confirmado = output<void>();
  readonly cancelado = output<void>();

  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    effect(() => {
      const dialogo = this.dialogo().nativeElement;
      if (this.abierto() && !dialogo.open) {
        dialogo.showModal();
      } else if (!this.abierto() && dialogo.open) {
        dialogo.close();
      }
    });
  }

  /** Escape o clic en "Cancelar": el padre decide cerrar cambiando [abierto]. */
  protected cancelar(evento?: Event): void {
    evento?.preventDefault();
    this.cancelado.emit();
  }
}
