import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { SeccionesService } from './secciones.service';

describe('SeccionesService', () => {
  const url = `${environment.apiUrl}/secciones`;
  let servicio: SeccionesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(SeccionesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista las secciones del periodo y los cursos', () => {
    servicio.listar(3).subscribe();
    servicio.cursos().subscribe();

    expect(http.expectOne(`${url}?periodoId=3`).request.method).toBe('GET');
    expect(http.expectOne(`${environment.apiUrl}/cursos`).request.method).toBe('GET');
  });

  it('crea y actualiza con el verbo de la API', () => {
    const datos = {
      periodoId: 1,
      cursoId: 2,
      docenteId: 3,
      codigo: 'GA101-B',
      vacantes: 25,
      aula: 'Lab 1',
      horarios: [{ diaSemana: 'LUNES' as const, horaInicio: '08:00', horaFin: '10:00' }],
    };
    servicio.crear(datos).subscribe();
    servicio.actualizar(7, datos).subscribe();

    expect(http.expectOne({ method: 'POST', url }).request.body).toEqual(datos);
    expect(http.expectOne({ method: 'PUT', url: `${url}/7` }).request.body).toEqual(datos);
  });
});
