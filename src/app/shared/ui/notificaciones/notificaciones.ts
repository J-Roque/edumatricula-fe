import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Icono, NombreIcono } from '../icono/icono';
import { NotificacionService, TipoNotificacion } from './notificacion.service';

const ICONO_POR_TIPO: Record<TipoNotificacion, NombreIcono> = {
  exito: 'check',
  error: 'alerta',
  info: 'info',
};

/** Muestra los avisos de NotificacionService. Se coloca una sola vez, en el componente raíz. */
@Component({
  selector: 'app-notificaciones',
  imports: [Icono],
  templateUrl: './notificaciones.html',
  styleUrl: './notificaciones.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Notificaciones {
  protected readonly servicio = inject(NotificacionService);
  protected readonly iconoPorTipo = ICONO_POR_TIPO;
}
