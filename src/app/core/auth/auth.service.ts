import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RespuestaLogin, Sesion, leerToken } from './sesion';

const CLAVE_SESION = 'edumatricula.sesion';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly sesionActual = signal<Sesion | null>(this.recuperar());

  readonly sesion = this.sesionActual.asReadonly();
  readonly autenticado = computed(() => this.sesionActual() !== null);
  readonly rol = computed(() => this.sesionActual()?.rol ?? null);

  iniciarSesion(correo: string, contrasena: string): Observable<Sesion> {
    return this.http
      .post<RespuestaLogin>(`${environment.apiUrl}/auth/login`, { correo, contrasena })
      .pipe(
        map(({ token, rol }) => {
          const datos = leerToken(token);
          const sesion: Sesion = { token, rol, correo: datos.sub, expira: datos.exp * 1000 };
          localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
          this.sesionActual.set(sesion);
          return sesion;
        }),
      );
  }

  cerrarSesion(): void {
    localStorage.removeItem(CLAVE_SESION);
    this.sesionActual.set(null);
    void this.router.navigateByUrl('/login');
  }

  token(): string | null {
    const sesion = this.sesionActual();
    if (sesion && sesion.expira <= Date.now()) {
      this.cerrarSesion();
      return null;
    }
    return sesion?.token ?? null;
  }

  private recuperar(): Sesion | null {
    try {
      const sesion = JSON.parse(localStorage.getItem(CLAVE_SESION) ?? 'null') as Sesion | null;
      return sesion && sesion.expira > Date.now() ? sesion : null;
    } catch {
      return null;
    }
  }
}
