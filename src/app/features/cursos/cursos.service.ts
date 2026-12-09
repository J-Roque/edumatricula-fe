import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Curso, DatosCurso } from './curso';

@Injectable({ providedIn: 'root' })
export class CursosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/cursos`;

  listar(): Observable<Curso[]> {
    return this.http.get<Curso[]>(this.url);
  }

  registrar(datos: DatosCurso): Observable<Curso> {
    return this.http.post<Curso>(this.url, datos);
  }

  actualizar(id: number, datos: DatosCurso): Observable<Curso> {
    return this.http.put<Curso>(`${this.url}/${id}`, datos);
  }

  asignarPrerrequisito(id: number, prerrequisitoId: number): Observable<Curso> {
    return this.http.post<Curso>(`${this.url}/${id}/prerrequisitos`, { prerrequisitoId });
  }
}
