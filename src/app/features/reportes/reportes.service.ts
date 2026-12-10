import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { FiltrosReporte, ReporteMatriculados } from './reporte-matriculados';

@Injectable({ providedIn: 'root' })
export class ReportesService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/reportes/matriculados`;

  /** Vacantes, matriculados y ocupación de cada sección del periodo (solo Secretaría). */
  matriculados(filtros: FiltrosReporte): Observable<ReporteMatriculados> {
    return this.http.get<ReporteMatriculados>(this.url, { params: this.parametros(filtros) });
  }

  /** El mismo reporte en CSV, para descargarlo como archivo. */
  matriculadosCsv(filtros: FiltrosReporte): Observable<Blob> {
    return this.http.get(this.url, {
      params: this.parametros(filtros).set('formato', 'csv'),
      responseType: 'blob',
    });
  }

  private parametros({ periodoId, cursoId, docenteId }: FiltrosReporte): HttpParams {
    let params = new HttpParams().set('periodoId', periodoId);
    if (cursoId !== null) params = params.set('cursoId', cursoId);
    if (docenteId !== null) params = params.set('docenteId', docenteId);
    return params;
  }
}
