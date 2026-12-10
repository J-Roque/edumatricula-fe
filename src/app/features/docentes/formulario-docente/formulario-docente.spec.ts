import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { Docente } from '../docente';
import { FormularioDocente } from './formulario-docente';

const url = `${environment.apiUrl}/docentes`;

const ANA: Docente = {
  id: 1,
  nombres: 'Ana',
  apellidos: 'Quispe',
  especialidad: 'Cocina',
  correo: 'ana@edumatricula.local',
  telefono: '999888777',
  correo_per: 'ana@gmail.com',
  activo: true,
};

describe('FormularioDocente', () => {
  let fixture: ComponentFixture<FormularioDocente>;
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
    escribir('doc-nombres', 'Ana');
    escribir('doc-apellidos', 'Quispe');
    escribir('doc-especialidad', 'Cocina');
    escribir('doc-telefono', '999888777');
    escribir('doc-correo', 'ana@edumatricula.local');
    escribir('doc-correo-per', 'ana@gmail.com');
  }

  async function enviar(): Promise<void> {
    html.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
  }

  async function abrir(docente: Docente | null = null): Promise<void> {
    fixture.componentRef.setInput('docente', docente);
    fixture.componentRef.setInput('abierto', true);
    await fixture.whenStable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(FormularioDocente);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
  });

  afterEach(() => http.verify());

  it('no envía datos incompletos y explica cada error', async () => {
    await abrir();
    escribir('doc-telefono', '12');
    await enviar();

    http.expectNone(url);
    expect(html.textContent).toContain('Ingresa los nombres');
    expect(html.textContent).toContain('Ingresa la especialidad');
    expect(html.textContent).toContain('El teléfono debe tener entre 7 y 9 dígitos');
  });

  it('registra un docente nuevo con su usuario (CA12.1)', async () => {
    await abrir();
    let guardado: Docente | undefined;
    fixture.componentInstance.guardado.subscribe((e) => (guardado = e));
    llenar();
    await enviar();

    const peticion = http.expectOne({ method: 'POST', url });
    expect(peticion.request.body).toEqual({
      nombres: 'Ana',
      apellidos: 'Quispe',
      especialidad: 'Cocina',
      correo: 'ana@edumatricula.local',
      telefono: '999888777',
      correo_per: 'ana@gmail.com',
    });
    peticion.flush(ANA);
    expect(guardado).toEqual(ANA);
  });

  it('manda la contraseña inicial solo si se escribió', async () => {
    await abrir();
    llenar();
    escribir('doc-password', 'Clave2026!');
    await enviar();

    expect(http.expectOne(url).request.body.passwordInicial).toBe('Clave2026!');
  });

  it('al editar carga los datos y usa PUT sin contraseña', async () => {
    await abrir(ANA);
    expect(html.querySelector<HTMLInputElement>('#doc-especialidad')!.value).toBe('Cocina');
    expect(html.querySelector('#doc-password')).toBeNull();

    escribir('doc-telefono', '988777666');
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
      .flush(
        {
          detail: 'Los datos enviados no son válidos.',
          errores: { correo_per: 'must be a well-formed email address' },
        },
        { status: 400, statusText: 'Bad Request' },
      );
    await fixture.whenStable();

    expect(html.textContent).toContain('must be a well-formed email address');
  });

  it('muestra junto al correo el rechazo por correo repetido', async () => {
    await abrir();
    llenar();
    await enviar();

    http
      .expectOne(url)
      .flush(
        { detail: 'El correo ana@edumatricula.local ya está registrado' },
        { status: 409, statusText: 'Conflict' },
      );
    await fixture.whenStable();

    const campoCorreo = html.querySelector('#doc-correo')!.closest('app-campo')!;
    expect(campoCorreo.textContent).toContain(
      'El correo ana@edumatricula.local ya está registrado',
    );
  });
  it('se cierra con la X, con Cancelar o con Escape', async () => {
    const cancelado = vi.fn();
    fixture.componentInstance.cancelado.subscribe(cancelado);
    await abrir();
    const dialogo = html.querySelector<HTMLDialogElement>('dialog')!;

    html.querySelector<HTMLButtonElement>('[aria-label="Cerrar"]')!.click();
    [...html.querySelectorAll<HTMLButtonElement>('button')]
      .find((b) => b.textContent?.trim() === 'Cancelar')!
      .click();
    const escape = new Event('cancel', { cancelable: true });
    dialogo.dispatchEvent(escape);

    expect(cancelado).toHaveBeenCalledTimes(3);
    expect(escape.defaultPrevented).toBe(true);

    fixture.componentRef.setInput('abierto', false);
    await fixture.whenStable();
    expect(dialogo.open).toBe(false);
  });

  it('si la API falla sin indicar el campo, no marca ningún campo y se puede reintentar', async () => {
    await abrir();
    llenar();
    await enviar();
    http.expectOne(url).flush(null, { status: 400, statusText: 'Bad Request' });
    await fixture.whenStable();
    await enviar();
    http.expectOne(url).flush({ detail: 'Error' }, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();

    expect(html.querySelectorAll('.campo__error, [role="alert"]').length).toBe(0);
    expect(html.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(false);
  });
});
