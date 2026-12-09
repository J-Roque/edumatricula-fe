import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { tokenDePrueba } from './token-prueba';

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', children: [] }]),
      ],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('guarda la sesión con el rol y el correo del token', () => {
    auth.iniciarSesion('ana@edumatricula.local', 'clave').subscribe();

    const peticion = http.expectOne(`${environment.apiUrl}/auth/login`);
    expect(peticion.request.body).toEqual({ correo: 'ana@edumatricula.local', contrasena: 'clave' });
    peticion.flush({ token: tokenDePrueba('ana@edumatricula.local'), rol: 'ESTUDIANTE' });

    expect(auth.autenticado()).toBe(true);
    expect(auth.rol()).toBe('ESTUDIANTE');
    expect(auth.sesion()?.correo).toBe('ana@edumatricula.local');
    expect(localStorage.getItem('edumatricula.sesion')).not.toBeNull();
  });

  it('cerrar sesión borra los datos guardados', () => {
    auth.iniciarSesion('ana@edumatricula.local', 'clave').subscribe();
    http
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({ token: tokenDePrueba('ana@edumatricula.local'), rol: 'ESTUDIANTE' });

    auth.cerrarSesion();

    expect(auth.autenticado()).toBe(false);
    expect(localStorage.getItem('edumatricula.sesion')).toBeNull();
  });

  it('un token vencido no se usa', () => {
    auth.iniciarSesion('ana@edumatricula.local', 'clave').subscribe();
    http
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({ token: tokenDePrueba('ana@edumatricula.local', -1), rol: 'ESTUDIANTE' });

    expect(auth.token()).toBeNull();
    expect(auth.autenticado()).toBe(false);
  });
});

describe('AuthService al abrir la app', () => {
  function abrirCon(guardado: string | null): AuthService {
    localStorage.clear();
    if (guardado !== null) {
      localStorage.setItem('edumatricula.sesion', guardado);
    }
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    return TestBed.inject(AuthService);
  }

  afterEach(() => localStorage.clear());

  it('recupera la sesión guardada si no venció', () => {
    const sesion = {
      token: tokenDePrueba('ana@edumatricula.local'),
      rol: 'DOCENTE',
      correo: 'ana@edumatricula.local',
      expira: Date.now() + 60_000,
    };
    const auth = abrirCon(JSON.stringify(sesion));

    expect(auth.autenticado()).toBe(true);
    expect(auth.rol()).toBe('DOCENTE');
    expect(auth.token()).toBe(sesion.token);
  });

  it('ignora una sesión vencida o datos dañados', () => {
    const vencida = { token: 't', rol: 'DOCENTE', correo: 'ana@edumatricula.local', expira: Date.now() - 1 };
    expect(abrirCon(JSON.stringify(vencida)).autenticado()).toBe(false);

    TestBed.resetTestingModule();
    const auth = abrirCon('{esto no es JSON');
    expect(auth.autenticado()).toBe(false);
    expect(auth.rol()).toBeNull();
    expect(auth.token()).toBeNull();
  });
});
