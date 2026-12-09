import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { tokenDePrueba } from '../auth/token-prueba';
import { Layout } from './layout';

describe('Layout (menú lateral y barra superior)', () => {
  let fixture: ComponentFixture<Layout>;
  let html: HTMLElement;

  function pantallaDeEscritorio(esEscritorio: boolean): void {
    window.matchMedia = vi
      .fn()
      .mockReturnValue({ matches: esEscritorio }) as typeof window.matchMedia;
  }

  async function pulsar(selector: string): Promise<void> {
    html.querySelector<HTMLElement>(selector)!.click();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    localStorage.clear();
    const correo = 'ana@edumatricula.local';
    localStorage.setItem(
      'edumatricula.sesion',
      JSON.stringify({
        token: tokenDePrueba(correo),
        rol: 'SECRETARIA',
        correo,
        expira: Date.now() + 3_600_000,
      }),
    );
    TestBed.configureTestingModule({ providers: [provideRouter([{ path: '**', children: [] }])] });
    fixture = TestBed.createComponent(Layout);
    html = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => localStorage.clear());

  it('muestra el menú del rol con el nombre del rol, el correo y las iniciales', () => {
    const menu = html.querySelector('app-barra-lateral')!;
    expect(menu.textContent).toContain('Estudiantes');
    expect(menu.textContent).toContain('Secretaría académica');
    expect(menu.textContent).toContain('ana@edumatricula.local');
    expect(menu.querySelector('.lateral__avatar')?.textContent).toBe('AN');
  });

  it('en escritorio el botón del menú lo vuelve angosto y deja solo los íconos', async () => {
    pantallaDeEscritorio(true);
    await pulsar('[title="Menú"]');

    const menu = html.querySelector('app-barra-lateral')!;
    expect(menu.classList).toContain('angosto');
    expect(menu.querySelector('.opcion__texto')).toBeNull();
    expect(menu.querySelector('.opcion')?.getAttribute('aria-label')).toBe('Inicio');
  });

  it('en pantallas pequeñas abre el menú en un panel que se cierra al tocar fuera o elegir una opción', async () => {
    pantallaDeEscritorio(false);
    await pulsar('[title="Menú"]');
    expect(html.querySelector('.panel')).not.toBeNull();

    await pulsar('.panel app-barra-lateral');
    expect(html.querySelector('.panel')).not.toBeNull();

    await pulsar('.panel');
    expect(html.querySelector('.panel')).toBeNull();

    await pulsar('[title="Menú"]');
    await pulsar('.panel .opcion');
    expect(html.querySelector('.panel')).toBeNull();
  });

  it('el botón de salir cierra la sesión y vuelve al login', async () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');
    await pulsar('[aria-label="Cerrar sesión"]');

    expect(TestBed.inject(AuthService).autenticado()).toBe(false);
    expect(navegar).toHaveBeenCalledWith('/login');
  });
});
