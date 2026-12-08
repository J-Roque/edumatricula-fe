import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { Rol } from '../modelos/rol';
import { autenticadoGuard, invitadoGuard, rolGuard } from './auth.guards';
import { AuthService } from './auth.service';

describe('guards de sesión', () => {
  const rol = { valor: null as Rol | null };
  const authFalso = {
    token: () => (rol.valor ? 'token' : null),
    autenticado: () => rol.valor !== null,
    rol: () => rol.valor,
  };

  function ejecutar(guard: typeof autenticadoGuard): boolean | string {
    const resultado = TestBed.runInInjectionContext(() =>
      guard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot),
    );
    return resultado instanceof UrlTree ? resultado.toString() : (resultado as boolean);
  }

  beforeEach(() => {
    rol.valor = null;
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: authFalso }],
    });
  });

  it('sin sesión manda al login', () => {
    expect(ejecutar(autenticadoGuard)).toBe('/login');
  });

  it('con sesión deja pasar y el login redirige al inicio', () => {
    rol.valor = 'DOCENTE';
    expect(ejecutar(autenticadoGuard)).toBe(true);
    expect(ejecutar(invitadoGuard)).toBe('/inicio');
  });

  it('un estudiante no entra a las rutas de secretaría (CA01.3)', () => {
    rol.valor = 'ESTUDIANTE';
    expect(ejecutar(rolGuard('SECRETARIA'))).toBe('/inicio');
    expect(ejecutar(rolGuard('ESTUDIANTE'))).toBe(true);
  });
});
