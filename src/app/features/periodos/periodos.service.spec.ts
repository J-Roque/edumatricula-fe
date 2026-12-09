import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { PeriodosService } from './periodos.service';

describe('PeriodosService', () => {
  const url = `${environment.apiUrl}/periodos`;
  let servicio: PeriodosService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(PeriodosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista y crea periodos', () => {
    const datos = {
      codigo: '2027-II',
      inicioMatricula: '2027-07-01',
      finMatricula: '2027-08-15',
      finRetiro: '2027-09-15',
      maxCreditos: 22,
    };
    servicio.listar().subscribe();
    servicio.crear(datos).subscribe();

    expect(http.expectOne({ method: 'GET', url }).request.method).toBe('GET');
    expect(http.expectOne({ method: 'POST', url }).request.body).toEqual(datos);
  });
});
