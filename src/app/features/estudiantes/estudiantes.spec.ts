import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Estudiante } from './estudiante';
import { Estudiantes } from './estudiantes';

const url = `${environment.apiUrl}/estudiantes`;

function estudiante(id: number, nombres: string, activo = true): Estudiante {
  return {
    id,
    codigo: `E00${id}`,
    nombres,
    apellidos: 'Quispe',
    dni: `1234567${id}`,
    correo: `${nombres.toLowerCase()}@edumatricula.local`,
    carrera: 'Gastronomía',
    telefono: '999888777',
    correo_per: `${nombres.toLowerCase()}@gmail.com`,
    activo,
  };
}

describe('Estudiantes', () => {
  let fixture: ComponentFixture<Estudiantes>;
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

  async function cargar(lista: Estudiante[]): Promise<void> {
    http.expectOne(url).flush(lista);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    fixture = TestBed.createComponent(Estudiantes);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('muestra los estudiantes de la API, del más reciente al más antiguo, con su estado', async () => {
    await cargar([estudiante(1, 'Ana'), estudiante(2, 'Luis', false)]);

    expect(filas()).toHaveLength(2);
    expect(filas()[0]).toContain('Luis Quispe');
    expect(filas()[0]).toContain('Inactivo');
    expect(filas()[1]).toContain('Ana Quispe');
    expect(filas()[1]).toContain('Activo');
    expect(html.textContent).toContain('2 registrados · 1 activos');
  });

  it('filtra por texto sin importar tildes ni mayúsculas', async () => {
    await cargar([estudiante(1, 'Ana'), estudiante(2, 'Luis')]);
    const buscador = html.querySelector<HTMLInputElement>('input[type="search"]')!;
    buscador.value = 'LUÍS';
    buscador.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(filas()).toHaveLength(1);
    expect(filas()[0]).toContain('Luis');
  });

  it('filtra por estado', async () => {
    await cargar([estudiante(1, 'Ana'), estudiante(2, 'Luis', false)]);
    boton('Inactivos').click();
    await fixture.whenStable();

    expect(filas()).toHaveLength(1);
    expect(filas()[0]).toContain('Luis');
  });

  it('pide confirmación antes de desactivar (CA02.3)', async () => {
    await cargar([estudiante(1, 'Ana')]);
    boton('Desactivar').click();
    await fixture.whenStable();
    http.expectNone(`${url}/1/estado`);

    const confirmar = html.querySelector<HTMLButtonElement>('.dialogo .boton--peligro')!;
    confirmar.click();
    await fixture.whenStable();

    const peticion = http.expectOne(`${url}/1/estado`);
    expect(peticion.request.body).toEqual({ activo: false });
    peticion.flush(estudiante(1, 'Ana', false));
    await fixture.whenStable();

    expect(filas()[0]).toContain('Inactivo');
  });

  it('activa sin pedir confirmación', async () => {
    await cargar([estudiante(2, 'Luis', false)]);
    boton('Activar').click();
    await fixture.whenStable();

    http.expectOne(`${url}/2/estado`).flush(estudiante(2, 'Luis'));
    await fixture.whenStable();
    expect(filas()[0]).toContain('Activo');
  });
});
