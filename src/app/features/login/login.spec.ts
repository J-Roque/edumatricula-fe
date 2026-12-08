import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { tokenDePrueba } from '../../core/auth/token-prueba';
import { Login } from './login';

describe('Login', () => {
  let fixture: ComponentFixture<Login>;
  let http: HttpTestingController;
  let html: HTMLElement;

  function escribir(id: string, valor: string): void {
    const input = html.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  async function enviar(): Promise<void> {
    html.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    fixture = TestBed.createComponent(Login);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('no envía el formulario vacío y marca los campos', async () => {
    await enviar();
    http.expectNone(`${environment.apiUrl}/auth/login`);
    expect(html.textContent).toContain('Ingresa tu correo');
    expect(html.textContent).toContain('Ingresa tu contraseña');
  });

  it('con credenciales válidas entra al inicio (CA01.1)', async () => {
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    escribir('correo', 'sec@edumatricula.local');
    escribir('contrasena', 'Secretaria2026!');
    await enviar();

    http
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({ token: tokenDePrueba('sec@edumatricula.local'), rol: 'SECRETARIA' });

    expect(navegar).toHaveBeenCalledWith('/inicio');
  });

  it('con credenciales incorrectas muestra el mensaje de la API (CA01.2)', async () => {
    escribir('correo', 'sec@edumatricula.local');
    escribir('contrasena', 'mala');
    await enviar();

    http
      .expectOne(`${environment.apiUrl}/auth/login`)
      .flush({ detail: 'Correo o contraseña incorrectos' }, { status: 401, statusText: 'Unauthorized' });
    await fixture.whenStable();

    expect(html.querySelector('[role="alert"]')?.textContent).toContain('Correo o contraseña incorrectos');
  });
});
