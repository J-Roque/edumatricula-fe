import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from './app.config';
import { tokenDePrueba } from './core/auth/token-prueba';
import { Rol } from './core/modelos/rol';

/** Deja guardada una sesión, como si el usuario ya hubiera iniciado sesión antes de abrir la app. */
function sesionGuardada(rol: Rol | null): void {
  localStorage.clear();
  if (rol) {
    const correo = 'ana@edumatricula.local';
    localStorage.setItem(
      'edumatricula.sesion',
      JSON.stringify({ token: tokenDePrueba(correo), rol, correo, expira: Date.now() + 3_600_000 }),
    );
  }
}

describe('Rutas de la aplicación', () => {
  let harness: RouterTestingHarness;

  /** Arma la app con su configuración real (rutas, guards, interceptor y títulos) y una API simulada. */
  async function abrirApp(rol: Rol | null): Promise<void> {
    sesionGuardada(rol);
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, provideHttpClientTesting()],
    });
    harness = await RouterTestingHarness.create();
  }

  async function ir(url: string): Promise<string> {
    await harness.navigateByUrl(url);
    await harness.fixture.whenStable();
    return TestBed.inject(Router).url;
  }

  function texto(): string {
    return (harness.fixture.nativeElement as HTMLElement).textContent ?? '';
  }

  function titulo(): string {
    return TestBed.inject(Title).getTitle();
  }

  afterEach(() => localStorage.clear());

  it('sin sesión, las pantallas internas llevan al login', async () => {
    await abrirApp(null);

    expect(await ir('/inicio')).toBe('/login');
    expect(texto()).toContain('Ingresar');
    expect(titulo()).toBe('Iniciar sesión · EduMatrícula');
  });

  it('con sesión, la ruta vacía y el login llevan al inicio con el menú del rol', async () => {
    await abrirApp('ESTUDIANTE');

    expect(await ir('/')).toBe('/inicio');
    expect(await ir('/login')).toBe('/inicio');
    expect(texto()).toContain('Panel de inicio');
    expect(texto()).toContain('Mis notas');
    expect(titulo()).toBe('Inicio · EduMatrícula');
  });

  it('un estudiante que entra a una ruta de secretaría vuelve al inicio (EP03)', async () => {
    await abrirApp('ESTUDIANTE');

    expect(await ir('/secretaria/estudiantes')).toBe('/inicio');
    expect(await ir('/docente/secciones')).toBe('/inicio');
  });

  it('secretaría abre todas sus pantallas, cada una con su título', async () => {
    await abrirApp('SECRETARIA');

    const pantallas: [string, string][] = [
      ['/secretaria/estudiantes', 'Estudiantes'],
      ['/secretaria/docentes', 'Docentes'],
      ['/secretaria/cursos', 'Cursos'],
      ['/secretaria/periodos', 'Periodos'],
      ['/secretaria/secciones', 'Secciones y horarios'],
      ['/secretaria/reportes', 'Reporte de matriculados'],
    ];
    for (const [url, nombre] of pantallas) {
      expect(await ir(url)).toBe(url);
      expect(titulo()).toBe(`${nombre} · EduMatrícula`);
    }
    expect(await ir('/estudiante/matricula')).toBe('/inicio');
  });

  it('el estudiante abre matrícula, horario y notas', async () => {
    await abrirApp('ESTUDIANTE');

    expect(await ir('/estudiante/matricula')).toBe('/estudiante/matricula');
    expect(titulo()).toBe('Matrícula · EduMatrícula');
    await ir('/estudiante/horario');
    expect(texto()).toContain('Mi horario');
    await ir('/estudiante/notas');
    expect(texto()).toContain('Mis notas');
  });

  it('el docente abre el registro de notas', async () => {
    await abrirApp('DOCENTE');

    expect(await ir('/docente/secciones')).toBe('/docente/secciones');
    expect(texto()).toContain('Registro de notas');
  });

  it('una dirección que no existe muestra la página 404', async () => {
    await abrirApp('SECRETARIA');

    await ir('/no-existe');
    expect(texto()).toContain('No encontramos esta página');
    expect(titulo()).toBe('Página no encontrada · EduMatrícula');
  });
});
