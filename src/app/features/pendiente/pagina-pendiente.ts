import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icono } from '../../shared/ui/icono/icono';
import { Tarjeta } from '../../shared/ui/tarjeta/tarjeta';

/**
 * Pantalla provisional de las rutas que todavía no se implementan.
 * Recibe los datos desde la ruta (data: { titulo, tarea, responsable }) y se reemplaza
 * por el componente real cuando se desarrolla la tarea.
 */
@Component({
  selector: 'app-pagina-pendiente',
  imports: [Icono, Tarjeta],
  templateUrl: './pagina-pendiente.html',
  styleUrl: './pagina-pendiente.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginaPendiente {
  readonly titulo = input.required<string>();
  readonly tarea = input.required<string>();
  readonly responsable = input.required<string>();
}
