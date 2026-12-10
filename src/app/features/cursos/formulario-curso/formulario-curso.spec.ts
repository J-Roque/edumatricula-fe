import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { Curso } from '../curso';
import { FormularioCurso } from './formulario-curso';

const url = `${environment.apiUrl}/cursos`;

const GA101: Curso = {
  id: 1,
  codigo: 'GA101',
  nombre: 'Cocina Peruana I',
  creditos: 4,
  activo: true,
  prerrequisitos: [],
};
const GA102: Curso = {
  id: 2,
  codigo: 'GA102',
  nombre: 'Pastelería',
  creditos: 3,
  activo: true,
  prerrequisitos: [],
};
const GA201: Curso = {
  id: 3,
  codigo: 'GA201',
  nombre: 'Cocina Peruana II',
  creditos: 4,
  activo: true,
  prerrequisitos: [{ id: 1, codigo: 'GA101', nombre: 'Cocina Peruana I' }],
};

describe('FormularioCurso', () => {
  let fixture: ComponentFixture<FormularioCurso>;
  let http: HttpTestingController;
  let html: HTMLElement;
  let guardado: Curso | undefined;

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

  function casilla(codigo: string): HTMLInputElement {
    const opcion = [...html.querySelectorAll('.prerrequisitos__opcion')].find((o) =>
      o.textContent?.includes(codigo),
    )!;
    return opcion.querySelector('input')!;
  }

  async function enviar(): Promise<void> {
    html.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
  }

  async function abrir(curso: Curso | null = null): Promise<void> {
    fixture.componentRef.setInput('cursos', [GA101, GA102, GA201]);
    fixture.componentRef.setInput('curso', curso);
    fixture.componentRef.setInput('abierto', true);
    await fixture.whenStable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(FormularioCurso);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
    guardado = undefined;
    fixture.componentInstance.guardado.subscribe((c) => (guardado = c));
  });

  afterEach(() => http.verify());

  it('no envía sin código ni nombre y pide créditos mayores que 0', async () => {
    await abrir();
    escribir('cur-creditos', '0');
    await enviar();

    http.expectNone(url);
    expect(html.textContent).toContain('Ingresa el código del curso');
    expect(html.textContent).toContain('Ingresa el nombre del curso');
    expect(html.textContent).toContain('Los créditos deben ser mayores que 0');
  });

  it('registra el curso con el código en mayúsculas (CA03.1)', async () => {
    await abrir();
    escribir('cur-codigo', ' ga202 ');
    escribir('cur-nombre', 'Pastelería II');
    escribir('cur-creditos', '3');
    await enviar();

    const peticion = http.expectOne({ method: 'POST', url });
    expect(peticion.request.body).toEqual({
      codigo: 'GA202',
      nombre: 'Pastelería II',
      creditos: 3,
    });
    const nuevo = { ...GA102, id: 9, codigo: 'GA202' };
    peticion.flush(nuevo);
    await fixture.whenStable();
    expect(guardado).toEqual(nuevo);
  });

  it('después de registrar asigna los prerrequisitos marcados uno por uno (CA03.2)', async () => {
    await abrir();
    escribir('cur-codigo', 'GA301');
    escribir('cur-nombre', 'Cocina Fusión');
    casilla('GA101').click();
    casilla('GA102').click();
    await enviar();

    const nuevo: Curso = { ...GA101, id: 9, codigo: 'GA301', nombre: 'Cocina Fusión' };
    http.expectOne({ method: 'POST', url }).flush(nuevo);
    await fixture.whenStable();

    const primero = http.expectOne(`${url}/9/prerrequisitos`);
    expect(primero.request.body).toEqual({ prerrequisitoId: 1 });
    primero.flush({ ...nuevo, prerrequisitos: [GA101] });
    await fixture.whenStable();

    const segundo = http.expectOne(`${url}/9/prerrequisitos`);
    expect(segundo.request.body).toEqual({ prerrequisitoId: 2 });
    segundo.flush({ ...nuevo, prerrequisitos: [GA101, GA102] });
    await fixture.whenStable();

    expect(guardado?.prerrequisitos).toHaveLength(2);
  });

  it('al editar no ofrece el mismo curso y deja fijos los prerrequisitos ya asignados', async () => {
    await abrir(GA201);

    expect(html.querySelector<HTMLInputElement>('#cur-codigo')!.value).toBe('GA201');
    const codigos = [...html.querySelectorAll('.prerrequisitos__opcion')].map((o) => o.textContent);
    expect(codigos.some((t) => t?.includes('GA201'))).toBe(false);
    expect(casilla('GA101').checked).toBe(true);
    expect(casilla('GA101').disabled).toBe(true);

    await enviar();
    http.expectOne({ method: 'PUT', url: `${url}/3` }).flush(GA201);
    await fixture.whenStable();
    http.expectNone(`${url}/3/prerrequisitos`);
    expect(guardado).toEqual(GA201);
  });

  it('muestra junto al código el rechazo por código repetido (CA03.3)', async () => {
    await abrir();
    escribir('cur-codigo', 'GA101');
    escribir('cur-nombre', 'Otro');
    await enviar();

    http
      .expectOne(url)
      .flush(
        { detail: 'Ya existe un curso con el código GA101' },
        { status: 409, statusText: 'Conflict' },
      );
    await fixture.whenStable();

    const campo = html.querySelector('#cur-codigo')!.closest('app-campo')!;
    expect(campo.textContent).toContain('Ya existe un curso con el código GA101');
    expect(guardado).toBeUndefined();
  });

  it('si falla un prerrequisito no vuelve a crear el curso al reintentar', async () => {
    await abrir();
    escribir('cur-codigo', 'GA301');
    escribir('cur-nombre', 'Cocina Fusión');
    casilla('GA101').click();
    await enviar();

    const nuevo: Curso = { ...GA101, id: 9, codigo: 'GA301', nombre: 'Cocina Fusión' };
    http.expectOne({ method: 'POST', url }).flush(nuevo);
    await fixture.whenStable();
    http
      .expectOne(`${url}/9/prerrequisitos`)
      .flush(
        { detail: 'Dependencia circular' },
        { status: 422, statusText: 'Unprocessable Entity' },
      );
    await fixture.whenStable();
    expect(guardado).toBeUndefined();

    await enviar();
    http.expectOne({ method: 'PUT', url: `${url}/9` }).flush(nuevo);
    await fixture.whenStable();
    http.expectOne(`${url}/9/prerrequisitos`).flush({ ...nuevo, prerrequisitos: [GA101] });
    await fixture.whenStable();
    expect(guardado?.id).toBe(9);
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

  it('muestra junto a cada campo los rechazos de la API', async () => {
    await abrir();
    escribir('cur-codigo', 'GA202');
    escribir('cur-nombre', 'Pastelería II');
    escribir('cur-creditos', '3');

    await enviar();
    http
      .expectOne(url)
      .flush(
        { detail: 'Datos inválidos', errores: { nombre: 'El nombre es muy largo' } },
        { status: 400, statusText: 'Bad Request' },
      );
    await fixture.whenStable();
    expect(html.querySelector('#cur-nombre')!.closest('app-campo')!.textContent).toContain(
      'El nombre es muy largo',
    );

    await enviar();
    http
      .expectOne(url)
      .flush(
        { detail: 'Los créditos no pueden superar 6' },
        { status: 422, statusText: 'Unprocessable Content' },
      );
    await fixture.whenStable();
    expect(html.querySelector('#cur-creditos')!.closest('app-campo')!.textContent).toContain(
      'Los créditos no pueden superar 6',
    );

    await enviar();
    http.expectOne(url).flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    expect(html.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(false);
  });
});
