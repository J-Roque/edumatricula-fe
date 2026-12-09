import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { HorarioService } from './horario.service';

describe('HorarioService', () => {
  it('pide el horario del estudiante de la sesión', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    TestBed.inject(HorarioService).miHorario().subscribe();

    expect(http.expectOne(`${environment.apiUrl}/estudiantes/me/horario`).request.method).toBe(
      'GET',
    );
    http.verify();
  });
});
