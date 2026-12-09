import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DatosDocente, Docente } from './docente';

@Injectable({ providedIn: 'root' })
export class DocentesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/docentes`;

  listar(): Observable<Docente[]> {
    return this.http.get<Docente[]>(this.url);
  }

  registrar(datos: DatosDocente): Observable<Docente> {
    return this.http.post<Docente>(this.url, datos);
  }

  actualizar(id: number, datos: DatosDocente): Observable<Docente> {
    return this.http.put<Docente>(`${this.url}/${id}`, datos);
  }

  cambiarEstado(id: number, activo: boolean): Observable<Docente> {
    return this.http.patch<Docente>(`${this.url}/${id}/estado`, { activo });
  }
}
