import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../../environments/environment';
import { Docente } from '../../docentes/docente';
import { CursoOpcion, Seccion } from '../seccion';
import { FormularioSeccion } from './formulario-seccion';

const url = `${environment.apiUrl}/secciones`;

const CURSOS: CursoOpcion[] = [
  { id: 1, codigo: 'GA101', nombre: 'Cocina básica', creditos: 4, activo: true },
  { id: 2, codigo: 'GA999', nombre: 'Curso inactivo', creditos: 2, activo: false },
];

const DOCENTES: Docente[] = [
  {
    id: 7,
    nombres: 'Carmen',
    apellidos: 'Rojas',
    especialidad: 'Cocina',
    correo: 'carmen@edumatricula.local',
    telefono: '999888777',
    correo_per: 'carmen@example.com',
    activo: true,
  },
];

const GA101A: Seccion = {
  id: 4,
  codigo: 'GA101-A',
  periodoId: 2,
  periodoCodigo: '2027-I',
  cursoId: 1,
  cursoCodigo: 'GA101',
  cursoNombre: 'Cocina básica',
  creditos: 4,
  docenteId: 7,
  docenteNombre: 'Carmen Rojas',
  vacantes: 30,
  aula: 'Lab 1',
  horarios: [
    { diaSemana: 'LUNES', horaInicio: '08:00:00', horaFin: '10:00:00' },
    { diaSemana: 'MIERCOLES', horaInicio: '08:00:00', horaFin: '10:00:00' },
  ],
};

describe('FormularioSeccion', () => {
  let fixture: ComponentFixture<FormularioSeccion>;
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

  function elegir(id: string, texto: string): void {
    const select = html.querySelector<HTMLSelectElement>(`#${id}`)!;
    select.selectedIndex = [...select.options].findIndex((o) => o.text.includes(texto));
    select.dispatchEvent(new Event('change'));
  }

  function boton(texto: string): HTMLButtonElement {
    return [...html.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes(texto),
    )!;
  }

  async function enviar(): Promise<void> {
    html.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
  }

  async function abrir(seccion: Seccion | null = null): Promise<void> {
    fixture.componentRef.setInput('cursos', CURSOS);
    fixture.componentRef.setInput('docentes', DOCENTES);
    fixture.componentRef.setInput('periodoId', 2);
    fixture.componentRef.setInput('seccion', seccion);
    fixture.componentRef.setInput('abierto', true);
    await fixture.whenStable();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(FormularioSeccion);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
  });

  afterEach(() => http.verify());

  it('solo ofrece cursos activos', async () => {
    await abrir();
    const opciones = [...html.querySelectorAll<HTMLOptionElement>('#sec-curso option')].map(
      (o) => o.text,
    );
    expect(opciones.some((t) => t.includes('GA101'))).toBe(true);
    expect(opciones.some((t) => t.includes('GA999'))).toBe(false);
  });

  it('pide curso, docente, código y vacantes mayores que 0 antes de enviar', async () => {
    await abrir();
    escribir('sec-vacantes', '0');
    await enviar();

    http.expectNone(url);
    expect(html.textContent).toContain('Elige el curso');
    expect(html.textContent).toContain('Elige el docente');
    expect(html.textContent).toContain('Ingresa el código de la sección');
    expect(html.textContent).toContain('Las vacantes deben ser mayores que 0');
  });

  it('no envía un bloque cuya hora de fin no es posterior a la de inicio', async () => {
    await abrir();
    elegir('sec-curso', 'GA101');
    elegir('sec-docente', 'Rojas');
    escribir('sec-codigo', 'GA101-B');
    escribir('sec-inicio-0', '10:00');
    escribir('sec-fin-0', '09:00');
    await enviar();

    http.expectNone(url);
    expect(html.textContent).toContain('La hora de fin debe ser posterior a la de inicio');
  });

  it('crea la sección en el periodo con todos sus bloques (CA04.2)', async () => {
    await abrir();
    let guardada: Seccion | undefined;
    fixture.componentInstance.guardado.subscribe((s) => (guardada = s));
    elegir('sec-curso', 'GA101');
    elegir('sec-docente', 'Rojas');
    escribir('sec-codigo', 'ga101-b');
    escribir('sec-aula', ' Lab 2 ');
    boton('Agregar bloque').click();
    await fixture.whenStable();
    await enviar();

    const peticion = http.expectOne({ method: 'POST', url });
    expect(peticion.request.body).toEqual({
      periodoId: 2,
      cursoId: 1,
      docenteId: 7,
      codigo: 'GA101-B',
      vacantes: 30,
      aula: 'Lab 2',
      horarios: [
        { diaSemana: 'LUNES', horaInicio: '08:00', horaFin: '10:00' },
        { diaSemana: 'MARTES', horaInicio: '08:00', horaFin: '10:00' },
      ],
    });
    peticion.flush(GA101A);
    expect(guardada).toEqual(GA101A);
  });

  it('al editar carga los bloques y usa PUT; se puede quitar un bloque', async () => {
    await abrir(GA101A);
    expect(html.querySelectorAll('.horario__bloque')).toHaveLength(2);
    expect(html.querySelector<HTMLInputElement>('#sec-codigo')!.value).toBe('GA101-A');

    html.querySelector<HTMLButtonElement>('[aria-label="Quitar el bloque 2"]')!.click();
    await fixture.whenStable();
    await enviar();

    const peticion = http.expectOne({ method: 'PUT', url: `${url}/4` });
    expect(peticion.request.body.horarios).toEqual([
      { diaSemana: 'LUNES', horaInicio: '08:00', horaFin: '10:00' },
    ]);
  });

  it('muestra junto al docente el rechazo por cruce de horario (CA04.3)', async () => {
    await abrir(GA101A);
    await enviar();

    http
      .expectOne(`${url}/4`)
      .flush(
        { detail: 'El docente ya tiene la sección CO101-A en ese horario' },
        { status: 422, statusText: 'Unprocessable Entity' },
      );
    await fixture.whenStable();

    const campo = html.querySelector('#sec-docente')!.closest('app-campo')!;
    expect(campo.textContent).toContain('El docente ya tiene la sección CO101-A en ese horario');
  });

  it('muestra en el horario el rechazo por bloques que se cruzan entre sí', async () => {
    await abrir(GA101A);
    await enviar();

    http
      .expectOne(`${url}/4`)
      .flush(
        { detail: 'Los bloques horarios de la sección se cruzan entre sí' },
        { status: 422, statusText: 'Unprocessable Entity' },
      );
    await fixture.whenStable();

    expect(html.querySelector('.horario')!.textContent).toContain(
      'Los bloques horarios de la sección se cruzan entre sí',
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

  it('muestra junto a cada campo los rechazos de la API', async () => {
    await abrir(GA101A);

    await enviar();
    http
      .expectOne(`${url}/4`)
      .flush(
        { detail: 'Datos inválidos', errores: { vacantes: 'Debe haber al menos 1 vacante' } },
        { status: 400, statusText: 'Bad Request' },
      );
    await fixture.whenStable();
    expect(html.querySelector('#sec-vacantes')!.closest('app-campo')!.textContent).toContain(
      'Debe haber al menos 1 vacante',
    );

    await enviar();
    http
      .expectOne(`${url}/4`)
      .flush(
        { detail: 'Ya existe la sección GA101-A en el periodo' },
        { status: 409, statusText: 'Conflict' },
      );
    await fixture.whenStable();
    expect(html.querySelector('#sec-codigo')!.closest('app-campo')!.textContent).toContain(
      'Ya existe la sección GA101-A en el periodo',
    );

    await enviar();
    http
      .expectOne(`${url}/4`)
      .flush(
        { detail: 'El curso está inactivo' },
        { status: 422, statusText: 'Unprocessable Content' },
      );
    await fixture.whenStable();
    expect(html.querySelector('#sec-curso')!.closest('app-campo')!.textContent).toContain(
      'El curso está inactivo',
    );

    await enviar();
    http.expectOne(`${url}/4`).flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    expect(html.querySelector<HTMLButtonElement>('button[type="submit"]')!.disabled).toBe(false);
  });
});
