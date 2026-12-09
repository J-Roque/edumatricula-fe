import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Docente } from './docente';
import { Docentes } from './docentes';
import { By } from '@angular/platform-browser';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { FormularioDocente } from './formulario-docente/formulario-docente';

const url = `${environment.apiUrl}/docentes`;

function docente(id: number, nombres: string, activo = true, especialidad = 'Cocina'): Docente {
  return {
    id,
    nombres,
    apellidos: 'Quispe',
    especialidad,
    correo: `${nombres.toLowerCase()}@edumatricula.local`,
    telefono: '999888777',
    correo_per: `${nombres.toLowerCase()}@gmail.com`,
    activo,
  };
}

describe('Docentes', () => {
  let fixture: ComponentFixture<Docentes>;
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

  function filas(): string[] {
    return [...html.querySelectorAll('tbody tr')].map((fila) => fila.textContent ?? '');
  }

  function boton(texto: string): HTMLButtonElement {
    return [...html.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === texto)!;
  }

  async function cargar(lista: Docente[]): Promise<void> {
    http.expectOne(url).flush(lista);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    fixture = TestBed.createComponent(Docentes);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('muestra los docentes de la API, del más reciente al más antiguo, con su estado', async () => {
    await cargar([docente(1, 'Ana'), docente(2, 'Luis', false)]);

    expect(filas()).toHaveLength(2);
    expect(filas()[0]).toContain('Luis Quispe');
    expect(filas()[0]).toContain('Inactivo');
    expect(filas()[1]).toContain('Ana Quispe');
    expect(filas()[1]).toContain('Activo');
    expect(html.textContent).toContain('2 registrados · 1 activos');
  });

  it('filtra por texto sin importar tildes ni mayúsculas', async () => {
    await cargar([docente(1, 'Ana'), docente(2, 'Luis')]);
    const buscador = html.querySelector<HTMLInputElement>('input[type="search"]')!;
    buscador.value = 'LUÍS';
    buscador.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(filas()).toHaveLength(1);
    expect(filas()[0]).toContain('Luis');
  });

  it('busca por especialidad', async () => {
    await cargar([docente(1, 'Ana'), docente(2, 'Luis', true, 'Contabilidad')]);
    const buscador = html.querySelector<HTMLInputElement>('input[type="search"]')!;
    buscador.value = 'conta';
    buscador.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(filas()).toHaveLength(1);
    expect(filas()[0]).toContain('Luis');
  });

  it('filtra por estado', async () => {
    await cargar([docente(1, 'Ana'), docente(2, 'Luis', false)]);
    boton('Inactivos').click();
    await fixture.whenStable();

    expect(filas()).toHaveLength(1);
    expect(filas()[0]).toContain('Luis');
  });

  it('pide confirmación antes de desactivar', async () => {
    await cargar([docente(1, 'Ana')]);
    boton('Desactivar').click();
    await fixture.whenStable();
    http.expectNone(`${url}/1/estado`);

    const confirmar = html.querySelector<HTMLButtonElement>('.dialogo .boton--peligro')!;
    confirmar.click();
    await fixture.whenStable();

    const peticion = http.expectOne(`${url}/1/estado`);
    expect(peticion.request.body).toEqual({ activo: false });
    peticion.flush(docente(1, 'Ana', false));
    await fixture.whenStable();

    expect(filas()[0]).toContain('Inactivo');
  });

  it('activa sin pedir confirmación', async () => {
    await cargar([docente(2, 'Luis', false)]);
    boton('Activar').click();
    await fixture.whenStable();

    http.expectOne(`${url}/2/estado`).flush(docente(2, 'Luis'));
    await fixture.whenStable();
    expect(filas()[0]).toContain('Activo');
  });
  function formulario(): FormularioDocente {
    return fixture.debugElement.query(By.directive(FormularioDocente)).componentInstance;
  }

  function dialogoFormulario(): HTMLDialogElement {
    return html.querySelector<HTMLDialogElement>('app-formulario-docente dialog')!;
  }

  function avisos(): string[] {
    return TestBed.inject(NotificacionService)
      .notificaciones()
      .map((aviso) => aviso.mensaje);
  }

  it('filtra solo los activos', async () => {
    await cargar([docente(1, 'Ana'), docente(2, 'Luis', false)]);
    boton('Activos').click();
    await fixture.whenStable();

    expect(filas()).toHaveLength(1);
    expect(filas()[0]).toContain('Ana');
  });

  it('registra desde el formulario, cierra el diálogo y pone el registro primero', async () => {
    await cargar([docente(1, 'Ana')]);
    boton('Nuevo docente').click();
    await fixture.whenStable();
    expect(dialogoFormulario().open).toBe(true);

    formulario().guardado.emit(docente(2, 'Luis'));
    await fixture.whenStable();

    expect(dialogoFormulario().open).toBe(false);
    expect(filas()[0]).toContain('Luis Quispe');
    expect(avisos()).toContain('Se registró a Luis Quispe. Ya puede iniciar sesión con luis@edumatricula.local.');
  });

  it('edita un registro con sus datos cargados y actualiza solo su fila', async () => {
    await cargar([docente(1, 'Ana'), docente(2, 'Luis')]);
    html.querySelector<HTMLButtonElement>('[aria-label="Editar a Ana Quispe"]')!.click();
    await fixture.whenStable();
    expect(html.querySelector<HTMLInputElement>('#doc-nombres')!.value).toBe('Ana');

    formulario().guardado.emit({ ...docente(1, 'Ana'), apellidos: 'Torres' });
    await fixture.whenStable();

    expect(filas()).toHaveLength(2);
    expect(filas()[0]).toContain('Luis Quispe');
    expect(filas()[1]).toContain('Ana Torres');
    expect(avisos()).toContain('Se actualizaron los datos de Ana Torres.');
  });

  it('cancelar cierra el formulario y el diálogo de desactivar sin llamar a la API', async () => {
    await cargar([docente(1, 'Ana')]);
    boton('Nuevo docente').click();
    await fixture.whenStable();
    formulario().cancelado.emit();
    await fixture.whenStable();
    expect(dialogoFormulario().open).toBe(false);

    boton('Desactivar').click();
    await fixture.whenStable();
    html.querySelector<HTMLButtonElement>('app-dialogo-confirmacion .boton--secundario')!.click();
    await fixture.whenStable();

    expect(html.querySelector<HTMLDialogElement>('app-dialogo-confirmacion dialog')!.open).toBe(false);
    http.expectNone(`${url}/1/estado`);
  });

  it('si la API falla al cargar, deja de mostrar "Cargando"', async () => {
    http.expectOne(url).flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();

    expect(html.textContent).not.toContain('Cargando');
    expect(html.textContent).toContain('Todavía no hay docentes registrados.');
  });
});
