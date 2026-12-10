import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { MisNotasService } from './mis-notas.service';

describe('MisNotasService', () => {
  it('pide las notas del estudiante de la sesión', () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);

    TestBed.inject(MisNotasService).misNotas().subscribe();

    expect(http.expectOne(`${environment.apiUrl}/estudiantes/me/notas`).request.method).toBe('GET');
    http.verify();
  });
});
