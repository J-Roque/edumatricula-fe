import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MisNotasEstudiante } from './mis-notas-estudiante';

@Injectable({ providedIn: 'root' })
export class MisNotasService {
  private readonly http = inject(HttpClient);

  /** Notas, promedio y condición de cada curso del estudiante de la sesión. */
  misNotas(): Observable<MisNotasEstudiante> {
    return this.http.get<MisNotasEstudiante>(`${environment.apiUrl}/estudiantes/me/notas`);
  }
}
