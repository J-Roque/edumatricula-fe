import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { CursosService } from './cursos.service';

describe('CursosService', () => {
  const url = `${environment.apiUrl}/cursos`;
  let servicio: CursosService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(CursosService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista los cursos', () => {
    servicio.listar().subscribe();
    expect(http.expectOne(url).request.method).toBe('GET');
  });

  it('registra, actualiza y asigna prerrequisitos con el verbo de la API', () => {
    const datos = { codigo: 'GA201', nombre: 'Cocina Peruana II', creditos: 4 };
    servicio.registrar(datos).subscribe();
    servicio.actualizar(3, datos).subscribe();
    servicio.asignarPrerrequisito(3, 1).subscribe();

    expect(http.expectOne({ method: 'POST', url }).request.body).toEqual(datos);
    expect(http.expectOne({ method: 'PUT', url: `${url}/3` }).request.body).toEqual(datos);
    expect(http.expectOne({ method: 'POST', url: `${url}/3/prerrequisitos` }).request.body).toEqual(
      {
        prerrequisitoId: 1,
      },
    );
  });
});
