import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Periodo } from '../periodos/periodo';
import { Seccion, formatearBloque } from './seccion';
import { Secciones } from './secciones';
import { By } from '@angular/platform-browser';
import { NotificacionService } from '../../shared/ui/notificaciones/notificacion.service';
import { FormularioSeccion } from './formulario-seccion/formulario-seccion';

const api = environment.apiUrl;

const ABIERTO: Periodo = {
  id: 2,
  codigo: '2027-I',
  inicioMatricula: '2026-12-01',
  finMatricula: '2027-03-15',
  finRetiro: '2027-04-15',
  maxCreditos: 22,
  estado: 'ABIERTO',
};
const CERRADO: Periodo = {
  ...ABIERTO,
  id: 1,
  codigo: '2026-II',
  inicioMatricula: '2026-07-01',
  estado: 'CERRADO',
};

function seccion(id: number, codigo: string, docenteNombre = 'Carmen Rojas'): Seccion {
  return {
    id,
    codigo,
    periodoId: 2,
    periodoCodigo: '2027-I',
    cursoId: 1,
    cursoCodigo: 'GA101',
    cursoNombre: 'Cocina básica',
    creditos: 4,
    docenteId: 1,
    docenteNombre,
    vacantes: 30,
    aula: 'Lab 1',
    horarios: [{ diaSemana: 'LUNES', horaInicio: '08:00:00', horaFin: '10:00:00' }],
  };
}

describe('formatearBloque', () => {
  it('muestra el día abreviado y las horas sin segundos', () => {
    expect(
      formatearBloque({ diaSemana: 'MIERCOLES', horaInicio: '14:00:00', horaFin: '16:30:00' }),
    ).toBe('Mié 14:00–16:30');
  });
});

describe('Secciones', () => {
  let fixture: ComponentFixture<Secciones>;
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

  function botonNueva(): HTMLButtonElement {
    return [...html.querySelectorAll<HTMLButtonElement>('button')].find((b) =>
      b.textContent?.includes('Nueva sección'),
    )!;
  }

  async function crear(periodoPedido: string | null): Promise<void> {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              queryParamMap: convertToParamMap(periodoPedido ? { periodo: periodoPedido } : {}),
            },
          },
        },
      ],
    });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(Secciones);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
    await fixture.whenStable();
    http.expectOne(`${api}/cursos`).flush([]);
    http.expectOne(`${api}/docentes`).flush([]);
    http.expectOne(`${api}/periodos`).flush([CERRADO, ABIERTO]);
    await fixture.whenStable();
  }

  afterEach(() => http.verify());

  it('por defecto muestra las secciones del periodo abierto', async () => {
    await crear(null);
    http
      .expectOne(`${api}/secciones?periodoId=2`)
      .flush([seccion(2, 'GA101-B'), seccion(1, 'GA101-A')]);
    await fixture.whenStable();

    expect(filas()[0]).toContain('GA101-A');
    expect(filas()[0]).toContain('Lun 08:00–10:00');
    expect(html.textContent).toContain('2 secciones · 60 vacantes en total');
    expect(botonNueva().disabled).toBe(false);
  });

  it('abre el periodo pedido en la URL y no deja agregar secciones si está cerrado', async () => {
    await crear('1');
    http.expectOne(`${api}/secciones?periodoId=1`).flush([]);
    await fixture.whenStable();

    expect(html.textContent).toContain('Este periodo todavía no tiene secciones.');
    expect(botonNueva().disabled).toBe(true);
  });

  it('busca por docente', async () => {
    await crear(null);
    http
      .expectOne(`${api}/secciones?periodoId=2`)
      .flush([seccion(1, 'GA101-A'), seccion(2, 'CO101-A', 'Patricia Mendoza')]);
    await fixture.whenStable();

    const buscador = html.querySelector<HTMLInputElement>('input[type="search"]')!;
    buscador.value = 'patricia';
    buscador.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    expect(filas()).toHaveLength(1);
    expect(filas()[0]).toContain('CO101-A');
  });
  function avisos(): string[] {
    return TestBed.inject(NotificacionService)
      .notificaciones()
      .map((aviso) => aviso.mensaje);
  }

  function formulario(): FormularioSeccion {
    return fixture.debugElement.query(By.directive(FormularioSeccion)).componentInstance;
  }

  it('registra y edita secciones manteniendo el orden por código', async () => {
    await crear(null);
    http.expectOne(`${api}/secciones?periodoId=2`).flush([seccion(2, 'GA101-B')]);
    await fixture.whenStable();

    botonNueva().click();
    await fixture.whenStable();
    formulario().guardado.emit(seccion(1, 'GA101-A'));
    await fixture.whenStable();
    expect(filas()[0]).toContain('GA101-A');
    expect(avisos()).toContain(
      'Se creó la sección GA101-A de Cocina básica. Ya aparece en la oferta del periodo.',
    );

    html.querySelector<HTMLButtonElement>('[aria-label="Editar la sección GA101-B"]')!.click();
    await fixture.whenStable();
    formulario().guardado.emit(seccion(2, 'GA101-B', 'Luis Quispe'));
    await fixture.whenStable();
    expect(filas()).toHaveLength(2);
    expect(filas()[1]).toContain('Luis Quispe');
    expect(avisos()).toContain('Se actualizó la sección GA101-B.');

    botonNueva().click();
    await fixture.whenStable();
    formulario().cancelado.emit();
    await fixture.whenStable();
    expect(html.querySelector<HTMLDialogElement>('app-formulario-seccion dialog')!.open).toBe(
      false,
    );
  });

  it('al cambiar de periodo carga sus secciones; si la API falla, no se queda cargando', async () => {
    await crear(null);
    http.expectOne(`${api}/secciones?periodoId=2`).flush([seccion(1, 'GA101-A')]);
    await fixture.whenStable();

    const periodo = html.querySelector<HTMLSelectElement>('.filtros__periodo select')!;
    periodo.value = '1';
    periodo.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    http
      .expectOne(`${api}/secciones?periodoId=1`)
      .flush(null, { status: 500, statusText: 'Server Error' });
    await fixture.whenStable();

    expect(html.textContent).not.toContain('Cargando');
    expect(filas()).toHaveLength(1);
  });
});
