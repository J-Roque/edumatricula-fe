import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { MisNotas, formatearNota, notasRegistradas } from './mis-notas';
import { CursoNotas, MisNotasEstudiante } from './mis-notas-estudiante';

const url = `${environment.apiUrl}/estudiantes/me/notas`;

const COCINA: CursoNotas = {
  matriculaId: 1,
  codigoCurso: 'GA101',
  nombreCurso: 'Cocina básica',
  creditos: 4,
  seccion: 'GA101-A',
  evaluaciones: [
    { evaluacionId: 1, nombreEvaluacion: 'Práctica 1', peso: 30, valor: 15 },
    { evaluacionId: 2, nombreEvaluacion: 'Examen parcial', peso: 30, valor: 12.5 },
    { evaluacionId: 3, nombreEvaluacion: 'Examen final', peso: 40, valor: 16 },
  ],
  promedioPonderado: 14.65,
  promedio: 15,
  condicion: 'APROBADO',
};

const CONTABILIDAD: CursoNotas = {
  matriculaId: 2,
  codigoCurso: 'CO101',
  nombreCurso: 'Contabilidad general',
  creditos: 4,
  seccion: 'CO101-A',
  evaluaciones: [
    { evaluacionId: 4, nombreEvaluacion: 'Parcial', peso: 50, valor: 10 },
    { evaluacionId: 5, nombreEvaluacion: 'Final', peso: 50, valor: null },
  ],
  promedioPonderado: null,
  promedio: null,
  condicion: 'EN_CURSO',
};

const ADMINISTRACION: CursoNotas = {
  matriculaId: 3,
  codigoCurso: 'AD101',
  nombreCurso: 'Administración general',
  creditos: 3,
  seccion: 'AD101-A',
  evaluaciones: [{ evaluacionId: 6, nombreEvaluacion: 'Final', peso: 100, valor: 8 }],
  promedioPonderado: 8,
  promedio: 8,
  condicion: 'DESAPROBADO',
};

function respuesta(cursos: CursoNotas[]): MisNotasEstudiante {
  return {
    codigoEstudiante: 'U2026001',
    nombreCompleto: 'Ana Quispe',
    periodo: cursos.length ? '2027-I' : '',
    cursos,
  };
}

describe('Formatos de Mis notas', () => {
  it('muestra la nota con hasta dos decimales y un guion si falta', () => {
    expect(formatearNota(15)).toBe('15');
    expect(formatearNota(12.5)).toBe('12.5');
    expect(formatearNota(13.755)).toBe('13.76');
    expect(formatearNota(null)).toBe('—');
  });

  it('cuenta las notas registradas de un curso', () => {
    expect(notasRegistradas(CONTABILIDAD)).toBe(1);
    expect(notasRegistradas(COCINA)).toBe(3);
  });
});

describe('MisNotas', () => {
  let fixture: ComponentFixture<MisNotas>;
  let http: HttpTestingController;
  let html: HTMLElement;

  function cursos(): HTMLElement[] {
    return [...html.querySelectorAll<HTMLElement>('app-tarjeta.curso')];
  }

  async function responder(cuerpo: MisNotasEstudiante): Promise<void> {
    http.expectOne(url).flush(cuerpo);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    fixture = TestBed.createComponent(MisNotas);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('muestra cada curso ordenado por código con sus notas, pesos y condición (HU10)', async () => {
    expect(html.textContent).toContain('Cargando tus notas…');
    await responder(respuesta([COCINA, CONTABILIDAD, ADMINISTRACION]));

    expect(html.textContent).toContain('Periodo 2027-I · Ana Quispe');
    expect(cursos().map((c) => c.querySelector('h2')?.textContent)).toEqual([
      'Administración general',
      'Contabilidad general',
      'Cocina básica',
    ]);

    const cocina = cursos()[2];
    expect(cocina.textContent).toContain('GA101 · Sección GA101-A · 4 créditos');
    expect(cocina.querySelector('app-insignia')?.textContent?.trim()).toBe('Aprobado');
    const filas = [...cocina.querySelectorAll('tbody tr')].map((fila) =>
      [...fila.querySelectorAll('td')].map((celda) => celda.textContent?.trim()).join(' | '),
    );
    expect(filas).toEqual([
      'Práctica 1 | 30 % | 15',
      'Examen parcial | 30 % | 12.5',
      'Examen final | 40 % | 16',
    ]);
    expect(cocina.querySelector('.promedio')?.textContent).toContain(
      'Promedio ponderado: 14.65 · Promedio final: 15',
    );
  });

  it('marca las notas pendientes y cuántas faltan para tener promedio', async () => {
    await responder(respuesta([CONTABILIDAD]));

    const curso = cursos()[0];
    expect(curso.querySelector('app-insignia')?.textContent?.trim()).toBe('En curso');
    expect(curso.querySelector('.pendiente')?.textContent).toBe('Pendiente');
    expect(curso.querySelector('.promedio')?.textContent?.replace(/\s+/g, ' ')).toContain(
      'Promedio: — · 1 de 2 notas registradas',
    );
  });

  it('resume cuántos cursos están aprobados, desaprobados y en curso', async () => {
    await responder(respuesta([COCINA, CONTABILIDAD, ADMINISTRACION]));

    const tarjetas = [...html.querySelectorAll('app-tarjeta-resumen')].map(
      (t) => t.textContent ?? '',
    );
    expect(tarjetas[0]).toContain('3');
    expect(tarjetas[0]).toContain('11 créditos');
    expect(tarjetas[1]).toContain('1');
    expect(tarjetas[2]).toContain('1');
    expect(tarjetas[3]).toContain('1');
    expect(cursos()[0].querySelector('.promedio__valor--peligro')?.textContent?.trim()).toBe('8');
  });

  it('avisa si un curso todavía no tiene evaluaciones', async () => {
    await responder(respuesta([{ ...CONTABILIDAD, evaluaciones: [] }]));

    expect(cursos()[0].textContent).toContain(
      'El docente todavía no registra las evaluaciones de este curso.',
    );
    expect(cursos()[0].querySelector('table')).toBeNull();
  });

  it('sin cursos matriculados invita a ir a matrícula', async () => {
    await responder(respuesta([]));

    expect(html.textContent).toContain(
      'Todavía no tienes cursos matriculados en un periodo abierto.',
    );
    expect(html.querySelector('a[href="/estudiante/matricula"]')).not.toBeNull();
  });

  it('si la API falla, permite reintentar', async () => {
    http.expectOne(url).flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    expect(html.textContent).toContain('No se pudieron cargar tus notas.');

    html.querySelector<HTMLButtonElement>('.vacio button')!.click();
    await fixture.whenStable();
    await responder(respuesta([COCINA]));

    expect(cursos()).toHaveLength(1);
  });
});
