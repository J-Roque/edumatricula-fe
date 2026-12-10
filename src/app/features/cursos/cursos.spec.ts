import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Curso } from './curso';
import { Cursos } from './cursos';
import { By } from '@angular/platform-browser';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { FormularioCurso } from './formulario-curso/formulario-curso';

const url = `${environment.apiUrl}/cursos`;

function curso(id: number, codigo: string, nombre: string, prerrequisitos: Curso[] = []): Curso {
  return {
    id,
    codigo,
    nombre,
    creditos: 4,
    activo: true,
    prerrequisitos: prerrequisitos.map(({ id, codigo, nombre }) => ({ id, codigo, nombre })),
  };
}

const GA101 = curso(1, 'GA101', 'Cocina Peruana I');
const GA201 = curso(2, 'GA201', 'Cocina Peruana II', [GA101]);
const CO101 = curso(3, 'CO101', 'Contabilidad General');

describe('Cursos', () => {
  let fixture: ComponentFixture<Cursos>;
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

  async function cargar(lista: Curso[]): Promise<void> {
    http.expectOne(url).flush(lista);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(Cursos);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('muestra los cursos ordenados por código con sus prerrequisitos', async () => {
    await cargar([GA201, GA101, CO101]);

    expect(filas()).toHaveLength(3);
    expect(filas()[0]).toContain('CO101');
    expect(filas()[1]).toContain('GA101');
    expect(filas()[1]).toContain('Ninguno');
    expect(filas()[2]).toContain('GA201');
    expect(filas()[2]).toContain('GA101');
    expect(html.textContent).toContain('3 registrados · 1 con prerrequisitos');
  });

  it('busca por código o nombre sin importar tildes', async () => {
    await cargar([GA101, CO101]);
    const buscador = html.querySelector<HTMLInputElement>('input[type="search"]')!;
    buscador.value = 'contábilidad';
    buscador.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(filas()).toHaveLength(1);
    expect(filas()[0]).toContain('CO101');
  });

  it('avisa cuando no hay cursos', async () => {
    await cargar([]);
    expect(html.textContent).toContain('Todavía no hay cursos registrados.');
  });
  function avisos(): string[] {
    return TestBed.inject(NotificacionService)
      .notificaciones()
      .map((aviso) => aviso.mensaje);
  }

  function formulario(): FormularioCurso {
    return fixture.debugElement.query(By.directive(FormularioCurso)).componentInstance;
  }

  function dialogoFormulario(): HTMLDialogElement {
    return html.querySelector<HTMLDialogElement>('app-formulario-curso dialog')!;
  }

  it('registra un curso nuevo desde el formulario y lo agrega a la lista', async () => {
    await cargar([curso(1, 'GA101', 'Cocina básica')]);
    [...html.querySelectorAll<HTMLButtonElement>('button')]
      .find((b) => b.textContent?.includes('Nuevo curso'))!
      .click();
    await fixture.whenStable();
    expect(dialogoFormulario().open).toBe(true);

    formulario().guardado.emit(curso(2, 'AD101', 'Administración general'));
    await fixture.whenStable();

    expect(dialogoFormulario().open).toBe(false);
    expect(html.textContent).toContain('AD101');
    expect(avisos()).toContain('Se registró el curso AD101 Administración general.');
  });

  it('edita un curso y actualiza solo su fila; cancelar cierra el formulario', async () => {
    await cargar([curso(1, 'GA101', 'Cocina básica'), curso(2, 'AD101', 'Administración general')]);
    html.querySelector<HTMLButtonElement>('[aria-label="Editar el curso GA101"]')!.click();
    await fixture.whenStable();

    formulario().guardado.emit(curso(1, 'GA101', 'Cocina básica peruana'));
    await fixture.whenStable();
    expect(html.textContent).toContain('Cocina básica peruana');
    expect(html.textContent).toContain('Administración general');
    expect(avisos()).toContain('Se actualizó el curso GA101 Cocina básica peruana.');

    html.querySelector<HTMLButtonElement>('[aria-label="Editar el curso AD101"]')!.click();
    await fixture.whenStable();
    formulario().cancelado.emit();
    await fixture.whenStable();
    expect(dialogoFormulario().open).toBe(false);
  });

  it('si la API falla al cargar, deja de mostrar "Cargando"', async () => {
    http.expectOne(url).flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();

    expect(html.textContent).not.toContain('Cargando');
  });
});
