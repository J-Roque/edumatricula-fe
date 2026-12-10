import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { ReportesService } from './reportes.service';

describe('ReportesService', () => {
  const url = `${environment.apiUrl}/reportes/matriculados`;
  let servicio: ReportesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(ReportesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('pide el reporte del periodo y solo manda los filtros elegidos', () => {
    servicio.matriculados({ periodoId: 7, cursoId: null, docenteId: null }).subscribe();
    servicio.matriculados({ periodoId: 7, cursoId: 3, docenteId: 5 }).subscribe();

    expect(http.expectOne(`${url}?periodoId=7`).request.method).toBe('GET');
    expect(http.expectOne(`${url}?periodoId=7&cursoId=3&docenteId=5`).request.method).toBe('GET');
  });

  it('pide el CSV como archivo', () => {
    servicio.matriculadosCsv({ periodoId: 7, cursoId: null, docenteId: 5 }).subscribe();

    const peticion = http.expectOne(`${url}?periodoId=7&docenteId=5&formato=csv`);
    expect(peticion.request.responseType).toBe('blob');
  });
});
