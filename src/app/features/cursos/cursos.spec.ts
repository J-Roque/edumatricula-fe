import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Curso } from './curso';
import { Cursos } from './cursos';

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
});
