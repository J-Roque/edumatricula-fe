import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { DocentesService } from './docentes.service';

describe('DocentesService', () => {
  const url = `${environment.apiUrl}/docentes`;
  let servicio: DocentesService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(DocentesService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lista los docentes', () => {
    servicio.listar().subscribe();
    expect(http.expectOne(url).request.method).toBe('GET');
  });

  it('registra, actualiza y cambia el estado con el verbo de la API', () => {
    const datos = {
      nombres: 'Ana',
      apellidos: 'Quispe',
      especialidad: 'Cocina',
      correo: 'ana@edumatricula.local',
      telefono: '999888777',
      correo_per: 'ana@gmail.com',
    };
    servicio.registrar(datos).subscribe();
    servicio.actualizar(5, datos).subscribe();
    servicio.cambiarEstado(5, false).subscribe();

    expect(http.expectOne({ method: 'POST', url }).request.body).toEqual(datos);
    expect(http.expectOne({ method: 'PUT', url: `${url}/5` }).request.body).toEqual(datos);
    expect(http.expectOne({ method: 'PATCH', url: `${url}/5/estado` }).request.body).toEqual({ activo: false });
  });
});
