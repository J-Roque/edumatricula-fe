import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Horario, aMinutos, textoHorario } from './horario';
import { CursoHorario, HorarioEstudiante } from './horario-estudiante';

const url = `${environment.apiUrl}/estudiantes/me/horario`;

const GA101: CursoHorario = {
  codigoCurso: 'GA101',
  nombreCurso: 'Cocina básica',
  creditos: 4,
  seccion: 'GA101-A',
  aula: 'Taller 1',
  docente: 'Carmen Rojas',
  horarios: [
    { diaSemana: 'LUNES', horaInicio: '08:00:00', horaFin: '10:00:00' },
    { diaSemana: 'MIERCOLES', horaInicio: '08:00:00', horaFin: '10:00:00' },
  ],
};

const MA101: CursoHorario = {
  codigoCurso: 'MA101',
  nombreCurso: 'Matemática financiera',
  creditos: 3,
  seccion: 'MA101-A',
  aula: null,
  docente: 'Jorge Villanueva',
  horarios: [{ diaSemana: 'SABADO', horaInicio: '14:30:00', horaFin: '16:00:00' }],
};

function horario(cursos: CursoHorario[]): HorarioEstudiante {
  return {
    codigoEstudiante: 'U2026001',
    nombreCompleto: 'Ana Quispe',
    dni: '70000001',
    carrera: 'Gastronomía',
    periodo: cursos.length ? '2027-I' : '',
    totalCreditos: cursos.reduce((s, c) => s + c.creditos, 0),
    cursos,
  };
}

describe('funciones del horario', () => {
  it('convierte la hora a minutos y arma el texto de cada curso', () => {
    expect(aMinutos('14:30:00')).toBe(870);
    expect(textoHorario(GA101)).toBe('Lun 08:00–10:00, Mié 08:00–10:00');
  });
});

describe('Horario', () => {
  let fixture: ComponentFixture<Horario>;
  let http: HttpTestingController;
  let html: HTMLElement;

  async function cargar(datos: HorarioEstudiante): Promise<void> {
    http.expectOne(url).flush(datos);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    fixture = TestBed.createComponent(Horario);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('ubica cada curso en su día y hora (CA07.1)', async () => {
    await cargar(horario([GA101]));

    const dias = [...html.querySelectorAll('.grilla__dia')].map((d) => d.textContent?.trim());
    expect(dias).toEqual(['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes']);

    const bloques = [...html.querySelectorAll<HTMLElement>('.grilla__bloque')];
    expect(bloques).toHaveLength(2);
    expect(bloques[0].style.gridColumn).toBe('2');
    expect(bloques[1].style.gridColumn).toBe('4');
    expect(bloques[0].style.gridRow).toBe('2 / 6');
    expect(bloques[0].textContent).toContain('08:00–10:00 · Taller 1');
  });

  it('agrega el sábado solo si hay clases ese día y alinea las medias horas', async () => {
    await cargar(horario([GA101, MA101]));

    expect(html.querySelectorAll('.grilla__dia')).toHaveLength(6);
    const sabado = [...html.querySelectorAll<HTMLElement>('.grilla__bloque')].find((b) =>
      b.textContent?.includes('MA101'),
    )!;
    expect(sabado.style.gridColumn).toBe('7');
    expect(sabado.style.gridRow).toBe('15 / 18');
  });

  it('resume cursos, créditos y horas por semana', async () => {
    await cargar(horario([GA101, MA101]));

    const resumen = html.querySelector('.resumen')!.textContent!;
    expect(resumen).toContain('2');
    expect(resumen).toContain('7');
    expect(resumen).toContain('5.5');
    expect(html.querySelector('.tabla tfoot')!.textContent).toContain('7');
  });

  it('arma la constancia con los datos del estudiante, sus cursos y el total de créditos (CA07.2)', async () => {
    await cargar(horario([GA101, MA101]));

    const constancia = html.querySelector('.constancia')!.textContent!;
    expect(constancia).toContain('Constancia de matrícula');
    expect(constancia).toContain('Ana Quispe');
    expect(constancia).toContain('U2026001');
    expect(constancia).toContain('70000001');
    expect(constancia).toContain('Gastronomía');
    expect(constancia).toContain('2027-I');
    expect(constancia).toContain('Matemática financiera');
    expect(html.querySelector('.constancia__tabla tfoot')!.textContent).toContain('7');
  });

  it('descarga la constancia con el diálogo de impresión (EP15)', async () => {
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    await cargar(horario([GA101]));

    html.querySelector<HTMLButtonElement>('.encabezado .boton--primario')!.click();
    expect(imprimir).toHaveBeenCalled();
  });

  it('sin matrículas activas invita a matricularse y no deja descargar', async () => {
    await cargar(horario([]));

    expect(html.textContent).toContain(
      'Todavía no tienes cursos matriculados en un periodo abierto.',
    );
    expect(html.querySelector<HTMLButtonElement>('.encabezado .boton--primario')!.disabled).toBe(
      true,
    );
  });
});
