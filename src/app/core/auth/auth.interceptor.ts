import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { AuthService } from './auth.service';

const RUTA_LOGIN = '/auth/login';

export const authInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const auth = inject(AuthService);
  const notificaciones = inject(NotificacionService);

  if (!peticion.url.startsWith(environment.apiUrl)) {
    return siguiente(peticion);
  }

  const esLogin = peticion.url.endsWith(RUTA_LOGIN);
  const token = esLogin ? null : auth.token();
  const conToken = token
    ? peticion.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : peticion;

  return siguiente(conToken).pipe(
    catchError((error: HttpErrorResponse) => {
      if (esLogin) {
        return throwError(() => error);
      }
      if (error.status === 401) {
        auth.cerrarSesion();
        notificaciones.error('Tu sesión venció. Vuelve a iniciar sesión.');
      } else if (error.status === 0) {
        notificaciones.error('No se pudo conectar con el servidor.');
      } else if (error.status !== 400) {
        notificaciones.error(error.error?.detail ?? 'Ocurrió un error inesperado.');
      }
      return throwError(() => error);
    }),
  );
};
