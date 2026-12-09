import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { Estudiante } from '../estudiante';
import { FormularioEstudiante } from './formulario-estudiante';

const url = `${environment.apiUrl}/estudiantes`;

const ANA: Estudiante = {
  id: 1,
  codigo: 'E001',
  nombres: 'Ana',
  apellidos: 'Quispe',
  dni: '12345678',
  correo: 'ana@edumatricula.local',
  carrera: 'Gastronomía',
  telefono: '999888777',
  correo_per: 'ana@gmail.com',
  activo: true,
};

describe('FormularioEstudiante', () => {
  let fixture: ComponentFixture<FormularioEstudiante>;
  let http: HttpTestingController;
  let html: HTMLElement;

  beforeAll(() => {
    HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
      this.open = false;
    };
  });

  function escribir(id: string, valor: string): void {
    const input = html.querySelector<HTMLInputElement>(`#${id}`)!;
    input.value = valor;
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('blur'));
  }

  function llenar(): void {
    escribir('est-nombres', 'Ana');
    escribir('est-apellidos', 'Quispe');
    escribir('est-dni', '12345678');
    escribir('est-telefono', '999888777');
    escribir('est-carrera', 'Gastronomía');
    escribir('est-correo', 'ana@edumatricula.local');
    escribir('est-correo-per', 'ana@gmail.com');
  }

  async function enviar(): Promise<void> {
    html.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
  }

  async function abrir(estudiante: Estudiante | null = null): Promise<void> {
    fixture.componentRef.setInput('estudiante', estudiante);
    fixture.componentRef.setInput('abierto', true);
    await fixture.whenStable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    fixture = TestBed.createComponent(FormularioEstudiante);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
  });

  afterEach(() => http.verify());

  it('no envía datos incompletos y explica cada error', async () => {
    await abrir();
    escribir('est-dni', '123');
    await enviar();

    http.expectNone(url);
    expect(html.textContent).toContain('Ingresa los nombres');
    expect(html.textContent).toContain('El DNI debe tener 8 dígitos');
  });

  it('registra un estudiante nuevo (CA02.1)', async () => {
    await abrir();
    let guardado: Estudiante | undefined;
    fixture.componentInstance.guardado.subscribe((e) => (guardado = e));
    llenar();
    await enviar();

    const peticion = http.expectOne({ method: 'POST', url });
    expect(peticion.request.body).toEqual({
      nombres: 'Ana',
      apellidos: 'Quispe',
      dni: '12345678',
      correo: 'ana@edumatricula.local',
      carrera: 'Gastronomía',
      telefono: '999888777',
      correo_per: 'ana@gmail.com',
    });
    peticion.flush(ANA);
    expect(guardado).toEqual(ANA);
  });

  it('manda la contraseña inicial solo si se escribió', async () => {
    await abrir();
    llenar();
    escribir('est-password', 'Clave2026!');
    await enviar();

    expect(http.expectOne(url).request.body.passwordInicial).toBe('Clave2026!');
  });

  it('al editar carga los datos y usa PUT sin contraseña', async () => {
    await abrir(ANA);
    expect(html.querySelector<HTMLInputElement>('#est-dni')!.value).toBe('12345678');
    expect(html.querySelector('#est-password')).toBeNull();

    escribir('est-telefono', '988777666');
    await enviar();

    const peticion = http.expectOne({ method: 'PUT', url: `${url}/1` });
    expect(peticion.request.body.telefono).toBe('988777666');
    expect(peticion.request.body.passwordInicial).toBeUndefined();
  });

  it('muestra junto al campo los errores de validación de la API', async () => {
    await abrir();
    llenar();
    await enviar();

    http
      .expectOne(url)
      .flush({ detail: 'Los datos enviados no son válidos.', errores: { dni: 'size must be between 0 and 8' } }, { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();

    expect(html.textContent).toContain('size must be between 0 and 8');
  });

  it('muestra junto al DNI el rechazo por DNI repetido (CA02.2)', async () => {
    await abrir();
    llenar();
    await enviar();

    http
      .expectOne(url)
      .flush({ detail: 'Ya existe un estudiante registrado con el DNI 12345678' }, { status: 409, statusText: 'Conflict' });
    await fixture.whenStable();

    const campoDni = html.querySelector('#est-dni')!.closest('app-campo')!;
    expect(campoDni.textContent).toContain('Ya existe un estudiante registrado con el DNI 12345678');
  });
});
