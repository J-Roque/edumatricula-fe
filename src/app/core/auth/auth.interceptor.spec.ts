import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from './auth.service';
import { tokenDePrueba } from './token-prueba';

describe('authInterceptor', () => {
  let cliente: HttpClient;
  let http: HttpTestingController;
  let auth: AuthService;
  const api = environment.apiUrl;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([{ path: 'login', children: [] }]),
      ],
    });
    cliente = TestBed.inject(HttpClient);
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);

    auth.iniciarSesion('sec@edumatricula.local', 'clave').subscribe();
    http.expectOne(`${api}/auth/login`).flush({ token: tokenDePrueba('sec@edumatricula.local'), rol: 'SECRETARIA' });
  });

  afterEach(() => http.verify());

  it('agrega el token a las peticiones de la API', () => {
    cliente.get(`${api}/estudiantes`).subscribe();
    const peticion = http.expectOne(`${api}/estudiantes`);
    expect(peticion.request.headers.get('Authorization')).toBe(`Bearer ${auth.sesion()?.token}`);
    peticion.flush([]);
  });

  it('no agrega el token a otras direcciones', () => {
    cliente.get('/assets/datos.json').subscribe();
    const peticion = http.expectOne('/assets/datos.json');
    expect(peticion.request.headers.has('Authorization')).toBe(false);
    peticion.flush({});
  });

  it('con 401 cierra la sesión', () => {
    cliente.get(`${api}/estudiantes`).subscribe({ error: () => undefined });
    http.expectOne(`${api}/estudiantes`).flush(null, { status: 401, statusText: 'Unauthorized' });
    expect(auth.autenticado()).toBe(false);
  });

  it('con 403 muestra el mensaje de la API', () => {
    const notificaciones = TestBed.inject(NotificacionService);
    cliente.get(`${api}/matriculas/9`).subscribe({ error: () => undefined });
    http
      .expectOne(`${api}/matriculas/9`)
      .flush({ detail: 'No tienes permiso' }, { status: 403, statusText: 'Forbidden' });

    expect(notificaciones.notificaciones().at(-1)?.mensaje).toBe('No tienes permiso');
    expect(auth.autenticado()).toBe(true);
  });
});
