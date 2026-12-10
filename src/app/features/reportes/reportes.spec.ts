import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  TestRequest,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { Curso } from '../cursos/curso';
import { Docente } from '../docentes/docente';
import { Periodo } from '../periodos/periodo';
import { ReporteMatriculados, SeccionReporte } from './reporte-matriculados';
import { Reportes, estadoOcupacion, formatearPorcentaje, periodoInicial } from './reportes';

const api = environment.apiUrl;
const urlReporte = `${api}/reportes/matriculados`;

function periodo(id: number, codigo: string, estado: Periodo['estado'], inicio: string): Periodo {
  return {
    id,
    codigo,
    estado,
    inicioMatricula: inicio,
    finMatricula: inicio,
    finRetiro: inicio,
    maxCreditos: 22,
  };
}

const PERIODOS = [
  periodo(1, '2026-II', 'CERRADO', '2026-08-01'),
  periodo(2, '2027-I', 'ABIERTO', '2027-03-01'),
];
const CURSOS: Curso[] = [
  {
    id: 3,
    codigo: 'GA101',
    nombre: 'Cocina básica',
    creditos: 4,
    activo: true,
    prerrequisitos: [],
  },
  {
    id: 4,
    codigo: 'AD101',
    nombre: 'Administración general',
    creditos: 3,
    activo: true,
    prerrequisitos: [],
  },
];
const DOCENTES: Docente[] = [
  {
    id: 5,
    nombres: 'Carmen',
    apellidos: 'Rojas',
    especialidad: 'Cocina',
    correo: 'carmen@edumatricula.local',
    telefono: '999888777',
    correo_per: 'carmen@gmail.com',
    activo: true,
  },
];

function seccion(
  datos: Partial<SeccionReporte> & Pick<SeccionReporte, 'seccionId'>,
): SeccionReporte {
  return {
    seccionCodigo: `S${datos.seccionId}`,
    cursoId: 3,
    cursoCodigo: 'GA101',
    cursoNombre: 'Cocina básica',
    docenteId: 5,
    docenteNombre: 'Carmen Rojas',
    aula: 'Taller 1',
    vacantes: 30,
    matriculados: 15,
    ocupacion: 50,
    ...datos,
  };
}

function reporte(secciones: SeccionReporte[], codigo = '2027-I'): ReporteMatriculados {
  const totalVacantes = secciones.reduce((s, x) => s + x.vacantes, 0);
  const totalMatriculados = secciones.reduce((s, x) => s + x.matriculados, 0);
  return {
    periodoId: 2,
    periodoCodigo: codigo,
    secciones,
    totalVacantes,
    totalMatriculados,
    ocupacion: totalVacantes ? Math.round((totalMatriculados * 1000) / totalVacantes) / 10 : 0,
  };
}

describe('Funciones del reporte', () => {
  it('clasifica la ocupación y la muestra como porcentaje', () => {
    expect(estadoOcupacion({ ocupacion: 100 })).toEqual({ texto: 'Llena', tono: 'peligro' });
    expect(estadoOcupacion({ ocupacion: 80 })).toEqual({ texto: 'Casi llena', tono: 'aviso' });
    expect(estadoOcupacion({ ocupacion: 79.9 })).toEqual({ texto: 'Con cupos', tono: 'exito' });
    expect(formatearPorcentaje(87.54)).toBe('87.5 %');
    expect(formatearPorcentaje(100)).toBe('100 %');
  });

  it('abre en el periodo abierto o, si no hay, en el más reciente', () => {
    expect(periodoInicial(PERIODOS)?.codigo).toBe('2027-I');
    const cerrados = [
      periodo(1, '2026-I', 'CERRADO', '2026-03-01'),
      periodo(2, '2026-II', 'CERRADO', '2026-08-01'),
    ];
    expect(periodoInicial(cerrados)?.codigo).toBe('2026-II');
    expect(periodoInicial([])).toBeNull();
  });
});

describe('Reportes', () => {
  let fixture: ComponentFixture<Reportes>;
  let http: HttpTestingController;
  let html: HTMLElement;

  function filas(): string[] {
    return [...html.querySelectorAll('tbody tr')].map((fila) =>
      [...fila.querySelectorAll('td')]
        .map((celda) => celda.textContent?.replace(/\s+/g, ' ').trim())
        .join(' | '),
    );
  }

  function selector(etiqueta: string): HTMLSelectElement {
    const filtro = [...html.querySelectorAll('.filtro')].find((f) =>
      f.textContent?.includes(etiqueta),
    )!;
    return filtro.querySelector('select')!;
  }

  async function elegir(etiqueta: string, valor: string): Promise<void> {
    const control = selector(etiqueta);
    control.value = valor;
    control.dispatchEvent(new Event('change'));
    await fixture.whenStable();
  }

  async function cargarOpciones(periodos = PERIODOS): Promise<void> {
    http.expectOne(`${api}/periodos`).flush(periodos);
    http.expectOne(`${api}/cursos`).flush(CURSOS);
    http.expectOne(`${api}/docentes`).flush(DOCENTES);
    await fixture.whenStable();
  }

  async function responder(peticion: TestRequest, cuerpo: ReporteMatriculados): Promise<void> {
    peticion.flush(cuerpo);
    await fixture.whenStable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(Reportes);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('abre con el periodo abierto y muestra cada sección con su ocupación (HU11)', async () => {
    await cargarOpciones();
    await responder(
      http.expectOne(`${urlReporte}?periodoId=2`),
      reporte([
        seccion({ seccionId: 1, seccionCodigo: 'GA101-A', matriculados: 30, ocupacion: 100 }),
        seccion({ seccionId: 2, seccionCodigo: 'GA101-B', matriculados: 24, ocupacion: 80 }),
        seccion({
          seccionId: 3,
          seccionCodigo: 'AD101-A',
          cursoId: 4,
          cursoCodigo: 'AD101',
          cursoNombre: 'Administración general',
          docenteNombre: 'Miguel Torres',
          aula: 'Aula 105',
          vacantes: 3,
          matriculados: 1,
          ocupacion: 33.3,
        }),
      ]),
    );

    expect(selector('Periodo').value).toBe('2');
    expect(filas()).toHaveLength(3);
    expect(filas()[0]).toContain('Administración general AD101 | AD101-A');
    expect(filas()[0]).toContain('Aula 105 | Miguel Torres | 3 | 1 | 33.3 % | Con cupos');
    expect(filas()[1]).toContain('GA101-A');
    expect(filas()[1]).toContain('Llena');
    expect(filas()[2]).toContain('Casi llena');
    const barra = html.querySelector<HTMLElement>('tbody tr .ocupacion__relleno')!;
    expect(barra.style.width).toBe('33.3%');
    expect(barra.classList).toContain('ocupacion__relleno--exito');

    const totales = [...html.querySelectorAll('app-tarjeta-resumen')].map((t) =>
      t.textContent?.replace(/\s+/g, ' '),
    );
    expect(totales[0]).toContain('3');
    expect(totales[0]).toContain('1 llena');
    expect(totales[1]).toContain('63');
    expect(totales[2]).toContain('55');
    expect(totales[2]).toContain('8 cupos libres');
    expect(totales[3]).toContain('87.3 %');
  });

  it('filtra por curso y docente, cambia de periodo y quita los filtros', async () => {
    await cargarOpciones();
    await responder(
      http.expectOne(`${urlReporte}?periodoId=2`),
      reporte([seccion({ seccionId: 1 })]),
    );

    await elegir('Curso', '3');
    await responder(
      http.expectOne(`${urlReporte}?periodoId=2&cursoId=3`),
      reporte([seccion({ seccionId: 1 })]),
    );
    await elegir('Docente', '5');
    await responder(http.expectOne(`${urlReporte}?periodoId=2&cursoId=3&docenteId=5`), reporte([]));
    expect(filas()[0]).toContain('Ninguna sección coincide con los filtros.');

    await elegir('Periodo', '1');
    await responder(
      http.expectOne(`${urlReporte}?periodoId=1&cursoId=3&docenteId=5`),
      reporte([], '2026-II'),
    );

    [...html.querySelectorAll<HTMLButtonElement>('button')]
      .find((b) => b.textContent?.trim() === 'Quitar filtros')!
      .click();
    await fixture.whenStable();
    await responder(http.expectOne(`${urlReporte}?periodoId=1`), reporte([], '2026-II'));
    expect(filas()[0]).toContain('Este periodo todavía no tiene secciones.');
    expect(html.textContent).not.toContain('Quitar filtros');

    await elegir('Curso', '3');
    await elegir('Curso', '');
    http.expectOne(`${urlReporte}?periodoId=1&cursoId=3`).flush(reporte([]));
    await responder(http.expectOne(`${urlReporte}?periodoId=1`), reporte([]));
  });

  it('descarga el CSV con los filtros de la pantalla', async () => {
    const crearUrl = vi.fn().mockReturnValue('blob:reporte');
    const liberarUrl = vi.fn();
    URL.createObjectURL = crearUrl;
    URL.revokeObjectURL = liberarUrl;
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
    await cargarOpciones();
    await responder(
      http.expectOne(`${urlReporte}?periodoId=2`),
      reporte([seccion({ seccionId: 1 })]),
    );

    const exportar = [...html.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes('Exportar CSV'),
    )!;
    exportar.click();
    await fixture.whenStable();
    expect(exportar.textContent).toContain('Descargando…');

    const peticion = http.expectOne(`${urlReporte}?periodoId=2&formato=csv`);
    peticion.flush(new Blob(['periodo,seccion'], { type: 'text/csv' }));
    await fixture.whenStable();

    expect(crearUrl).toHaveBeenCalled();
    expect(clic).toHaveBeenCalled();
    expect(liberarUrl).toHaveBeenCalledWith('blob:reporte');
    const avisos = TestBed.inject(NotificacionService)
      .notificaciones()
      .map((a) => a.mensaje);
    expect(avisos).toContain('Se descargó el reporte del periodo 2027-I.');
    expect(exportar.textContent).toContain('Exportar CSV');

    exportar.click();
    http
      .expectOne(`${urlReporte}?periodoId=2&formato=csv`)
      .flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();
    expect(exportar.disabled).toBe(false);
    clic.mockRestore();
  });

  it('sin secciones no deja exportar, y si falla el reporte lo deja vacío', async () => {
    await cargarOpciones();
    http
      .expectOne(`${urlReporte}?periodoId=2`)
      .flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();

    expect(html.querySelectorAll('app-tarjeta-resumen')).toHaveLength(0);
    const exportar = [...html.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes('Exportar CSV'),
    )!;
    expect(exportar.disabled).toBe(true);
  });

  it('avisa si todavía no hay periodos', async () => {
    await cargarOpciones([]);
    expect(html.textContent).toContain('Todavía no hay periodos académicos.');
  });

  it('si no carga las opciones, permite reintentar', async () => {
    http.expectOne(`${api}/periodos`).flush(null, { status: 500, statusText: 'Server Error' });
    http.expectOne(`${api}/cursos`);
    http.expectOne(`${api}/docentes`);
    await fixture.whenStable();
    expect(html.textContent).toContain('No se pudo cargar el reporte.');

    [...html.querySelectorAll<HTMLButtonElement>('button')]
      .find((b) => b.textContent?.trim() === 'Reintentar')!
      .click();
    await fixture.whenStable();
    await cargarOpciones();
    await responder(http.expectOne(`${urlReporte}?periodoId=2`), reporte([]));
    expect(filas()[0]).toContain('Este periodo todavía no tiene secciones.');
  });
});
