import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Seccion } from '../secciones/seccion';
import { NotasSeccion, validarNota } from './notas-seccion';
import { RegistroNotas } from './registro-notas';

const api = environment.apiUrl;

const SECCION: Seccion = {
  id: 7,
  codigo: 'GA101-A',
  periodoId: 1,
  periodoCodigo: '2027-I',
  cursoId: 2,
  cursoCodigo: 'GA101',
  cursoNombre: 'Cocina básica',
  creditos: 4,
  docenteId: 3,
  docenteNombre: 'Carmen Rojas Salazar',
  vacantes: 30,
  aula: 'Taller 1',
  horarios: [{ diaSemana: 'LUNES', horaInicio: '08:00:00', horaFin: '10:00:00' }],
};

const ESTUDIANTES = [
  { matriculaId: 100, estudianteId: 1, codigo: 'U001', nombres: 'Ana', apellidos: 'Quispe' },
  { matriculaId: 101, estudianteId: 2, codigo: 'U002', nombres: 'Luis', apellidos: 'Huamán' },
];

const CON_EVALUACIONES: NotasSeccion = {
  seccionId: 7,
  evaluaciones: [
    { id: 1, nombre: 'Parcial', peso: 40 },
    { id: 2, nombre: 'Final', peso: 60 },
  ],
  estudiantes: ESTUDIANTES,
  notas: [{ id: 50, matriculaId: 100, evaluacionId: 1, valor: 15 }],
};

describe('validarNota', () => {
  it('acepta 0 y 20 y rechaza -1 y 21 (EP16)', () => {
    expect(validarNota('0')).toBeNull();
    expect(validarNota('20')).toBeNull();
    expect(validarNota('12.5')).toBeNull();
    expect(validarNota('')).toBeNull();
    expect(validarNota('-1')).not.toBeNull();
    expect(validarNota('21')).toBe('La nota debe estar entre 0 y 20');
    expect(validarNota('abc')).not.toBeNull();
  });
});

describe('RegistroNotas', () => {
  let fixture: ComponentFixture<RegistroNotas>;
  let http: HttpTestingController;
  let html: HTMLElement;

  async function abrir(datos: NotasSeccion): Promise<void> {
    http.expectOne(`${api}/docentes/me/secciones`).flush([SECCION]);
    await fixture.whenStable();
    http.expectOne(`${api}/secciones/7/notas`).flush(datos);
    await fixture.whenStable();
  }

  function escribir(input: HTMLInputElement, valor: string): void {
    input.value = valor;
    input.dispatchEvent(new Event('input'));
  }

  function boton(texto: string): HTMLButtonElement {
    return [...html.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes(texto),
    )!;
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    fixture = TestBed.createComponent(RegistroNotas);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('pide definir las evaluaciones y solo deja guardar si los pesos suman 100 %', async () => {
    await abrir({ ...CON_EVALUACIONES, evaluaciones: [], notas: [] });

    expect(html.textContent).toContain('Suma de pesos: 100 %');
    const pesos = html.querySelectorAll<HTMLInputElement>('.evaluaciones__peso input');
    escribir(pesos[2], '30');
    await fixture.whenStable();
    expect(html.textContent).toContain('debe ser 100 %');
    expect(boton('Guardar evaluaciones').disabled).toBe(true);

    escribir(pesos[2], '40');
    await fixture.whenStable();
    boton('Guardar evaluaciones').click();

    const pedido = http.expectOne(`${api}/secciones/7/evaluaciones`);
    expect(pedido.request.method).toBe('POST');
    expect(pedido.request.body.evaluaciones.map((e: { peso: number }) => e.peso)).toEqual([
      30, 30, 40,
    ]);
    pedido.flush([]);
    await fixture.whenStable();
    http.expectOne(`${api}/secciones/7/notas`).flush(CON_EVALUACIONES);
  });

  it('muestra una fila por estudiante con sus notas guardadas (CA08.1)', async () => {
    await abrir(CON_EVALUACIONES);

    const filas = html.querySelectorAll('tbody tr');
    expect(filas).toHaveLength(2);
    expect(filas[0].textContent).toContain('Quispe, Ana');
    const notas = html.querySelectorAll<HTMLInputElement>('input.nota');
    expect(notas[0].value).toBe('15');
    expect(notas[1].value).toBe('');
    expect(html.textContent).toContain('1 de 4 notas registradas');
  });

  it('marca la nota fuera de rango y no deja guardar (CA08.2)', async () => {
    await abrir(CON_EVALUACIONES);

    const notas = html.querySelectorAll<HTMLInputElement>('input.nota');
    escribir(notas[1], '21');
    await fixture.whenStable();

    expect(notas[1].classList).toContain('nota--error');
    expect(html.textContent).toContain('La nota debe estar entre 0 y 20');
    expect(boton('Guardar notas').disabled).toBe(true);
  });

  it('envía solo las notas que cambiaron', async () => {
    await abrir(CON_EVALUACIONES);

    const notas = html.querySelectorAll<HTMLInputElement>('input.nota');
    escribir(notas[1], '20');
    escribir(notas[2], '0');
    await fixture.whenStable();
    expect(html.textContent).toContain('2 notas por guardar');
    boton('Guardar notas').click();

    const pedido = http.expectOne(`${api}/secciones/7/notas`);
    expect(pedido.request.method).toBe('PUT');
    expect(pedido.request.body.notas).toEqual([
      { matriculaId: 100, evaluacionId: 2, valor: 20 },
      { matriculaId: 101, evaluacionId: 1, valor: 0 },
    ]);
    pedido.flush([]);
    await fixture.whenStable();
    http.expectOne(`${api}/secciones/7/notas`).flush(CON_EVALUACIONES);
  });

  it('avisa si el docente no tiene secciones', async () => {
    http.expectOne(`${api}/docentes/me/secciones`).flush([]);
    await fixture.whenStable();

    expect(html.textContent).toContain('Todavía no tienes secciones asignadas');
  });
});
