import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DatosEstudiante, Estudiante } from './estudiante';

@Injectable({ providedIn: 'root' })
export class EstudiantesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/estudiantes`;

  listar(): Observable<Estudiante[]> {
    return this.http.get<Estudiante[]>(this.url);
  }

  registrar(datos: DatosEstudiante): Observable<Estudiante> {
    return this.http.post<Estudiante>(this.url, datos);
  }

  actualizar(id: number, datos: DatosEstudiante): Observable<Estudiante> {
    return this.http.put<Estudiante>(`${this.url}/${id}`, datos);
  }

  cambiarEstado(id: number, activo: boolean): Observable<Estudiante> {
    return this.http.patch<Estudiante>(`${this.url}/${id}/estado`, { activo });
  }
}
