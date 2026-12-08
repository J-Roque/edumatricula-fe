import { Injectable, signal } from '@angular/core';

export type TipoNotificacion = 'exito' | 'error' | 'info';

export interface Notificacion {
  id: number;
  tipo: TipoNotificacion;
  mensaje: string;
}

/** Tiempo que un aviso queda en pantalla, en milisegundos. Los errores duran más para que se alcancen a leer. */
export const DURACION_AVISO: Record<TipoNotificacion, number> = {
  exito: 4000,
  info: 4000,
  error: 7000,
};

/**
 * Avisos breves en la esquina de la pantalla.
 * <pre>
 * notificaciones.exito('Estudiante registrado');
 * notificaciones.error(problema.detail); // mensaje de la API (Problem Details)
 * </pre>
 * El interceptor de errores HTTP de la tarea T02 debe llamar a error() con el campo "detail" de la respuesta.
 */
@Injectable({ providedIn: 'root' })
export class NotificacionService {
  private siguienteId = 0;
  private readonly lista = signal<Notificacion[]>([]);

  readonly notificaciones = this.lista.asReadonly();

  exito(mensaje: string): void {
    this.mostrar('exito', mensaje);
  }

  error(mensaje: string): void {
    this.mostrar('error', mensaje);
  }

  info(mensaje: string): void {
    this.mostrar('info', mensaje);
  }

  cerrar(id: number): void {
    this.lista.update((lista) => lista.filter((notificacion) => notificacion.id !== id));
  }

  private mostrar(tipo: TipoNotificacion, mensaje: string): void {
    const id = ++this.siguienteId;
    this.lista.update((lista) => [...lista, { id, tipo, mensaje }]);
    setTimeout(() => this.cerrar(id), DURACION_AVISO[tipo]);
  }
}
