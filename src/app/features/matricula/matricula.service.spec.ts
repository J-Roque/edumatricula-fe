import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { MatriculaService } from './matricula.service';

describe('MatriculaService', () => {
  const url = environment.apiUrl;
  let servicio: MatriculaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    servicio = TestBed.inject(MatriculaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('pide el periodo vigente y la oferta de ese periodo', () => {
    servicio.periodoVigente().subscribe();
    servicio.oferta(7).subscribe();

    expect(http.expectOne(`${url}/periodos/vigente`).request.method).toBe('GET');
    expect(http.expectOne(`${url}/periodos/7/oferta`).request.method).toBe('GET');
  });

  it('envía las secciones elegidas para matricularse', () => {
    servicio.matricular([3, 5]).subscribe();

    const peticion = http.expectOne({ method: 'POST', url: `${url}/matriculas` });
    expect(peticion.request.body).toEqual({ seccionIds: [3, 5] });
  });
});
