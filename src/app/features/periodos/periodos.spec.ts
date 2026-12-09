import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { Periodo } from './periodo';
import { Periodos } from './periodos';

const url = `${environment.apiUrl}/periodos`;

function periodo(
  id: number,
  codigo: string,
  inicio: string,
  estado: Periodo['estado'] = 'ABIERTO',
): Periodo {
  return {
    id,
    codigo,
    inicioMatricula: inicio,
    finMatricula: '2027-03-15',
    finRetiro: '2027-04-15',
    maxCreditos: 22,
    estado,
  };
}

describe('Periodos', () => {
  let fixture: ComponentFixture<Periodos>;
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

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    fixture = TestBed.createComponent(Periodos);
    http = TestBed.inject(HttpTestingController);
    html = fixture.nativeElement;
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  it('muestra los periodos del más reciente al más antiguo con sus fechas', async () => {
    http
      .expectOne(url)
      .flush([periodo(1, '2026-II', '2026-07-01', 'CERRADO'), periodo(2, '2027-I', '2026-12-01')]);
    await fixture.whenStable();

    expect(filas()[0]).toContain('2027-I');
    expect(filas()[0]).toContain('01/12/2026 al 15/03/2027');
    expect(filas()[0]).toContain('Abierto');
    expect(filas()[1]).toContain('Cerrado');
    expect(html.textContent).toContain('2 registrados · 1 abiertos');
  });

  it('enlaza cada periodo con sus secciones', async () => {
    http.expectOne(url).flush([periodo(2, '2027-I', '2026-12-01')]);
    await fixture.whenStable();

    const enlace = html.querySelector<HTMLAnchorElement>('tbody a')!;
    expect(enlace.getAttribute('href')).toBe('/secretaria/secciones?periodo=2');
  });
});
