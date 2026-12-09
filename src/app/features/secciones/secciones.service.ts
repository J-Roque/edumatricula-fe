import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CursoOpcion, DatosSeccion, Seccion } from './seccion';

@Injectable({ providedIn: 'root' })
export class SeccionesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/secciones`;

  listar(periodoId: number): Observable<Seccion[]> {
    return this.http.get<Seccion[]>(this.url, { params: { periodoId } });
  }

  crear(datos: DatosSeccion): Observable<Seccion> {
    return this.http.post<Seccion>(this.url, datos);
  }

  actualizar(id: number, datos: DatosSeccion): Observable<Seccion> {
    return this.http.put<Seccion>(`${this.url}/${id}`, datos);
  }

  cursos(): Observable<CursoOpcion[]> {
    return this.http.get<CursoOpcion[]>(`${environment.apiUrl}/cursos`);
  }
}
