import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { Matricula, formatearBloque, formatearFecha } from './matricula';
import { OfertaSeccion, Periodo } from './oferta';

const api = environment.apiUrl;

const PERIODO: Periodo = {
  id: 7,
  codigo: '2027-I',
  inicioMatricula: '2027-03-01',
  finMatricula: '2027-03-15',
  finRetiro: '2027-04-01',
  maxCreditos: 10,
  estado: 'ABIERTO',
};

function seccion(
  datos: Partial<OfertaSeccion> & Pick<OfertaSeccion, 'seccionId' | 'cursoId'>,
): OfertaSeccion {
  return {
    seccionCodigo: `S${datos.seccionId}`,
    cursoCodigo: `C${datos.cursoId}`,
    cursoNombre: `Curso ${datos.cursoId}`,
    creditos: 4,
    docenteNombre: 'Rosa Huamán',
    aula: 'A-101',
    vacantes: 30,
    disponibles: 30,
    prerrequisitos: [],
    horarios: [{ diaSemana: 'LUNES', horaInicio: '08:00:00', horaFin: '10:00:00' }],
    matriculado: false,
    matriculaId: null,
    ...datos,
  };
}

describe('Formatos de la matrícula', () => {
  it('muestra las fechas como dd/mm/aaaa y los bloques con día y horas', () => {
    expect(formatearFecha('2027-03-01')).toBe('01/03/2027');
    expect(
      formatearBloque({ diaSemana: 'MIERCOLES', horaInicio: '14:00:00', horaFin: '16:30:00' }),
    ).toBe('Mié 14:00–16:30');
  });
});

describe('Matricula', () => {
  let fixture: ComponentFixture<Matricula>;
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

  function casilla(fila: number): HTMLInputElement {
    return html.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]')[fila];
  }

  function botonMatricularme(): HTMLButtonElement {
    return html.querySelector<HTMLButtonElement>('.pie__acciones .boton--primario')!;
  }

  async function cargar(oferta: OfertaSeccion[], periodo = PERIODO): Promise<void> {
    http.expectOne(`${api}/periodos/vigente`).flush(periodo);
    http.expectOne(`${api}/periodos/${periodo.id}/oferta`).flush(oferta);
    await fixture.whenStable();
  }

  async function marcar(fila: number): Promise<void> {
    casilla(fila).click();
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(Matricula);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('muestra el periodo vigente y su oferta con horario, cupos y estado', async () => {
    await cargar([
      seccion({ seccionId: 1, cursoId: 1, cursoNombre: 'Pastelería', disponibles: 0 }),
      seccion({ seccionId: 2, cursoId: 2, cursoNombre: 'Cocina peruana', matriculado: true }),
    ]);

    expect(html.textContent).toContain('Periodo 2027-I · Matrícula del 01/03/2027 al 15/03/2027');
    expect(filas()).toHaveLength(2);
    expect(filas()[0]).toContain('Cocina peruana');
    expect(filas()[0]).toContain('Lun 08:00–10:00');
    expect(filas()[0]).toContain('Matriculado');
    expect(filas()[1]).toContain('0 / 30');
    expect(filas()[1]).toContain('Sin cupos');
    expect(casilla(0).disabled).toBe(true);
    expect(casilla(1).disabled).toBe(true);
  });

  it('avisa cuando no hay un periodo con matrícula abierta', async () => {
    http
      .expectOne(`${api}/periodos/vigente`)
      .flush(
        { detail: 'No hay un periodo con matrícula abierta' },
        { status: 404, statusText: 'Not Found' },
      );
    await fixture.whenStable();

    expect(html.textContent).toContain('No hay matrícula abierta');
    expect(html.querySelector('table')).toBeNull();
  });

  it('deja una sola sección por curso y suma los créditos elegidos', async () => {
    await cargar([
      seccion({ seccionId: 1, cursoId: 1, seccionCodigo: 'A' }),
      seccion({ seccionId: 2, cursoId: 1, seccionCodigo: 'B' }),
      seccion({ seccionId: 3, cursoId: 2, creditos: 3 }),
    ]);

    await marcar(0);
    await marcar(1);
    await marcar(2);

    expect(casilla(0).checked).toBe(false);
    expect(casilla(1).checked).toBe(true);
    expect(filas()[1]).toContain('Elegida');
    expect(html.querySelector('.pie')?.textContent).toContain('2 secciones elegidas · 7 créditos');
  });

  it('no deja enviar si se supera el límite de créditos del periodo', async () => {
    await cargar([
      seccion({ seccionId: 1, cursoId: 1, creditos: 6, matriculado: true }),
      seccion({ seccionId: 2, cursoId: 2, creditos: 6 }),
    ]);

    await marcar(1);

    expect(html.textContent).toContain('Superas el límite de 10 créditos');
    expect(botonMatricularme().disabled).toBe(true);
  });

  it('confirma, envía las secciones elegidas y recarga la oferta', async () => {
    await cargar([seccion({ seccionId: 1, cursoId: 1 }), seccion({ seccionId: 3, cursoId: 2 })]);
    await marcar(1);

    botonMatricularme().click();
    await fixture.whenStable();
    http.expectNone(`${api}/matriculas`);

    html.querySelector<HTMLButtonElement>('.dialogo .boton--primario')!.click();
    await fixture.whenStable();

    const peticion = http.expectOne({ method: 'POST', url: `${api}/matriculas` });
    expect(peticion.request.body).toEqual({ seccionIds: [3] });
    peticion.flush([{ id: 9, seccionId: 3, creditos: 4 }]);
    await fixture.whenStable();

    http
      .expectOne(`${api}/periodos/7/oferta`)
      .flush([
        seccion({ seccionId: 1, cursoId: 1 }),
        seccion({ seccionId: 3, cursoId: 2, matriculado: true }),
      ]);
    await fixture.whenStable();

    const avisos = TestBed.inject(NotificacionService).notificaciones();
    expect(avisos.map((aviso) => aviso.mensaje)).toContain(
      'Te matriculaste en 1 sección (4 créditos).',
    );
    expect(filas()[1]).toContain('Matriculado');
    expect(casilla(0).disabled).toBe(false);
  });

  it('si la API rechaza la matrícula, recarga la oferta para mostrar los cupos actuales', async () => {
    await cargar([seccion({ seccionId: 1, cursoId: 1 })]);
    await marcar(0);
    botonMatricularme().click();
    await fixture.whenStable();
    html.querySelector<HTMLButtonElement>('.dialogo .boton--primario')!.click();
    await fixture.whenStable();

    http
      .expectOne(`${api}/matriculas`)
      .flush(
        { detail: 'Sección sin vacantes: S1' },
        { status: 422, statusText: 'Unprocessable Content' },
      );
    await fixture.whenStable();
    http
      .expectOne(`${api}/periodos/7/oferta`)
      .flush([seccion({ seccionId: 1, cursoId: 1, disponibles: 0 })]);
    await fixture.whenStable();

    expect(filas()[0]).toContain('Sin cupos');
    expect(html.querySelector('.pie')?.textContent).toContain('0 secciones elegidas');
  });
  it('pide confirmación antes de retirar y recarga la oferta (HU06)', async () => {
    await cargar([seccion({ seccionId: 1, cursoId: 1, matriculado: true, matriculaId: 50 })]);

    html.querySelector<HTMLButtonElement>('button.retirar')!.click();
    await fixture.whenStable();
    http.expectNone(`${api}/matriculas/50/retiro`);
    const dialogos = html.querySelectorAll('.dialogo');
    expect(dialogos[1].textContent).toContain('Te retirarás de Curso 1 (S1)');

    dialogos[1].querySelector<HTMLButtonElement>('.boton--peligro')!.click();
    await fixture.whenStable();

    const peticion = http.expectOne({ method: 'PATCH', url: `${api}/matriculas/50/retiro` });
    peticion.flush({ id: 50, estado: 'RETIRADA' });
    await fixture.whenStable();
    http.expectOne(`${api}/periodos/7/oferta`).flush([seccion({ seccionId: 1, cursoId: 1 })]);
    await fixture.whenStable();

    const avisos = TestBed.inject(NotificacionService).notificaciones();
    expect(avisos.map((aviso) => aviso.mensaje)).toContain('Te retiraste de Curso 1 (S1).');
    expect(filas()[0]).toContain('Disponible');
  });

  it('no muestra el botón de retiro si ya venció el plazo', async () => {
    await cargar([seccion({ seccionId: 1, cursoId: 1, matriculado: true, matriculaId: 50 })], {
      ...PERIODO,
      finRetiro: '2020-01-01',
    });

    expect(filas()[0]).toContain('Matriculado');
    expect(html.querySelector('button.retirar')).toBeNull();
  });

  it('busca por curso o docente sin importar tildes', async () => {
    await cargar([
      seccion({ seccionId: 1, cursoId: 1, cursoNombre: 'Pastelería' }),
      seccion({
        seccionId: 2,
        cursoId: 2,
        cursoNombre: 'Cocina peruana',
        docenteNombre: 'Luis Quispe',
      }),
    ]);
    const buscador = html.querySelector<HTMLInputElement>('input[type="search"]')!;

    buscador.value = 'pasteleria';
    buscador.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(filas()).toHaveLength(1);
    expect(filas()[0]).toContain('Pastelería');

    buscador.value = 'QUISPE';
    buscador.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(filas()[0]).toContain('Cocina peruana');

    buscador.value = 'zzz';
    buscador.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(filas()[0]).toContain('Ningún curso coincide con la búsqueda.');
  });

  it('avisa si el periodo todavía no tiene secciones', async () => {
    await cargar([]);
    expect(filas()[0]).toContain('Este periodo todavía no tiene secciones.');
    expect(botonMatricularme().disabled).toBe(true);
  });

  it('si no se pudo cargar, permite reintentar', async () => {
    http
      .expectOne(`${api}/periodos/vigente`)
      .flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    expect(html.textContent).toContain('No se pudo cargar la oferta');

    [...html.querySelectorAll<HTMLButtonElement>('button')]
      .find((b) => b.textContent?.trim() === 'Reintentar')!
      .click();
    await fixture.whenStable();
    http.expectOne(`${api}/periodos/vigente`).flush(PERIODO);
    http
      .expectOne(`${api}/periodos/7/oferta`)
      .flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    expect(html.textContent).toContain('No se pudo cargar la oferta');
  });

  it('limpiar quita las secciones elegidas y cancelar no envía nada', async () => {
    await cargar([seccion({ seccionId: 1, cursoId: 1 }), seccion({ seccionId: 2, cursoId: 2 })]);
    await marcar(0);
    await marcar(1);
    await marcar(1);
    expect(html.querySelector('.pie')?.textContent).toContain('1 sección elegida');

    botonMatricularme().click();
    await fixture.whenStable();
    expect(html.querySelector('dialog')?.textContent).toContain(
      'Te matricularás en 1 sección con 4 créditos',
    );
    html.querySelector<HTMLButtonElement>('.dialogo .boton--secundario')!.click();
    await fixture.whenStable();
    http.expectNone(`${api}/matriculas`);

    [...html.querySelectorAll<HTMLButtonElement>('.pie button')]
      .find((b) => b.textContent?.trim() === 'Limpiar')!
      .click();
    await fixture.whenStable();
    expect(html.querySelector('.pie')?.textContent).toContain('0 secciones elegidas');
    expect(botonMatricularme().disabled).toBe(true);
  });

  it('si la API responde 400, muestra su mensaje', async () => {
    await cargar([seccion({ seccionId: 1, cursoId: 1 }), seccion({ seccionId: 2, cursoId: 2 })]);
    await marcar(0);
    await marcar(1);
    botonMatricularme().click();
    await fixture.whenStable();
    expect(html.querySelector('dialog')?.textContent).toContain('2 secciones con 8 créditos');
    html.querySelector<HTMLButtonElement>('.dialogo .boton--primario')!.click();
    await fixture.whenStable();

    http
      .expectOne(`${api}/matriculas`)
      .flush(
        { detail: 'Datos inválidos', errores: { seccionIds: 'Elige al menos una sección' } },
        { status: 400, statusText: 'Bad Request' },
      );
    await fixture.whenStable();
    http
      .expectOne(`${api}/periodos/7/oferta`)
      .flush([seccion({ seccionId: 1, cursoId: 1 }), seccion({ seccionId: 2, cursoId: 2 })]);
    await fixture.whenStable();

    const avisos = TestBed.inject(NotificacionService).notificaciones();
    expect(avisos.map((aviso) => aviso.mensaje)).toContain('Elige al menos una sección');
    expect(html.querySelector('.pie')?.textContent).toContain('2 secciones elegidas');
  });
});
