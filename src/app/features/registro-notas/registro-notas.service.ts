import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Seccion } from '../secciones/seccion';
import { DatosEvaluacion, DatosNota, Evaluacion, Nota, NotasSeccion } from './notas-seccion';

@Injectable({ providedIn: 'root' })
export class RegistroNotasService {
  private readonly http = inject(HttpClient);
  private readonly api = environment.apiUrl;

  misSecciones(): Observable<Seccion[]> {
    return this.http.get<Seccion[]>(`${this.api}/docentes/me/secciones`);
  }

  notas(seccionId: number): Observable<NotasSeccion> {
    return this.http.get<NotasSeccion>(`${this.api}/secciones/${seccionId}/notas`);
  }

  registrarEvaluaciones(
    seccionId: number,
    evaluaciones: DatosEvaluacion[],
  ): Observable<Evaluacion[]> {
    return this.http.post<Evaluacion[]>(`${this.api}/secciones/${seccionId}/evaluaciones`, {
      evaluaciones,
    });
  }

  guardarNotas(seccionId: number, notas: DatosNota[]): Observable<Nota[]> {
    return this.http.put<Nota[]>(`${this.api}/secciones/${seccionId}/notas`, { notas });
  }
}
