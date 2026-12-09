import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MatriculaRegistrada, OfertaSeccion, Periodo } from './oferta';

@Injectable({ providedIn: 'root' })
export class MatriculaService {
  private readonly http = inject(HttpClient);
  private readonly url = environment.apiUrl;

  /** Periodo con la matrícula abierta hoy. Si no hay ninguno, la API responde 404. */
  periodoVigente(): Observable<Periodo> {
    return this.http.get<Periodo>(`${this.url}/periodos/vigente`);
  }

  /** Secciones del periodo con sus cupos disponibles y si el estudiante ya está matriculado. */
  oferta(periodoId: number): Observable<OfertaSeccion[]> {
    return this.http.get<OfertaSeccion[]>(`${this.url}/periodos/${periodoId}/oferta`);
  }

  /** Matricula al estudiante de la sesión en las secciones elegidas. Si falla una regla, no registra ninguna. */
  matricular(seccionIds: number[]): Observable<MatriculaRegistrada[]> {
    return this.http.post<MatriculaRegistrada[]>(`${this.url}/matriculas`, { seccionIds });
  }

  /** Retira al estudiante de una sección. Fuera del plazo de retiro la API responde 422. */
  retirar(matriculaId: number): Observable<MatriculaRegistrada> {
    return this.http.patch<MatriculaRegistrada>(`${this.url}/matriculas/${matriculaId}/retiro`, {});
  }
}
