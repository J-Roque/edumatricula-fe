import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { HorarioEstudiante } from './horario-estudiante';

@Injectable({ providedIn: 'root' })
export class HorarioService {
  private readonly http = inject(HttpClient);

  miHorario(): Observable<HorarioEstudiante> {
    return this.http.get<HorarioEstudiante>(`${environment.apiUrl}/estudiantes/me/horario`);
  }
}
