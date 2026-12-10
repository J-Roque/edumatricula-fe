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
  function avisos(): string[] {
    return TestBed.inject(NotificacionService)
      .notificaciones()
      .map((aviso) => aviso.mensaje);
  }

  it('los errores del login no se avisan aquí: los muestra la pantalla de login', () => {
    cliente.post(`${api}/auth/login`, {}).subscribe({ error: () => undefined });
    const peticion = http.expectOne(`${api}/auth/login`);
    expect(peticion.request.headers.has('Authorization')).toBe(false);
    peticion.flush({ detail: 'Correo o contraseña incorrectos' }, { status: 401, statusText: 'Unauthorized' });

    expect(avisos()).toEqual([]);
    expect(auth.autenticado()).toBe(true);
  });

  it('sin conexión con el servidor avisa que no se pudo conectar', () => {
    cliente.get(`${api}/estudiantes`).subscribe({ error: () => undefined });
    http.expectOne(`${api}/estudiantes`).error(new ProgressEvent('error'), { status: 0 });

    expect(avisos()).toEqual(['No se pudo conectar con el servidor.']);
  });

  it('con 400 no avisa: esos errores se muestran junto a cada campo del formulario', () => {
    cliente.post(`${api}/estudiantes`, {}).subscribe({ error: () => undefined });
    http
      .expectOne(`${api}/estudiantes`)
      .flush({ detail: 'Los datos enviados no son válidos.', errores: { dni: 'El DNI debe tener 8 dígitos' } }, { status: 400, statusText: 'Bad Request' });

    expect(avisos()).toEqual([]);
  });

  it('muestra el detalle del Problem Details y, si no viene, un mensaje genérico (EP23)', () => {
    cliente.post(`${api}/matriculas`, {}).subscribe({ error: () => undefined });
    http
      .expectOne(`${api}/matriculas`)
      .flush({ status: 422, detail: 'Sección sin vacantes: GA101-A' }, { status: 422, statusText: 'Unprocessable Content' });
    cliente.get(`${api}/cursos`).subscribe({ error: () => undefined });
    http.expectOne(`${api}/cursos`).flush(null, { status: 500, statusText: 'Server Error' });

    expect(avisos()).toEqual(['Sección sin vacantes: GA101-A', 'Ocurrió un error inesperado.']);
  });
});
