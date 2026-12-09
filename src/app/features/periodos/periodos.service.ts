import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { DatosPeriodo, Periodo } from './periodo';

@Injectable({ providedIn: 'root' })
export class PeriodosService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/periodos`;

  listar(): Observable<Periodo[]> {
    return this.http.get<Periodo[]>(this.url);
  }

  crear(datos: DatosPeriodo): Observable<Periodo> {
    return this.http.post<Periodo>(this.url, datos);
  }
}
