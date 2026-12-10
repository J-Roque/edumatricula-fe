/** Fila del reporte: una sección del periodo con sus cupos ocupados. */
export interface SeccionReporte {
  seccionId: number;
  seccionCodigo: string;
  cursoId: number;
  cursoCodigo: string;
  cursoNombre: string;
  docenteId: number;
  docenteNombre: string;
  aula: string;
  vacantes: number;
  matriculados: number;
  /** Porcentaje de 0 a 100 con un decimal (matriculados / vacantes). */
  ocupacion: number;
}

/** Respuesta de GET /api/reportes/matriculados. */
export interface ReporteMatriculados {
  periodoId: number;
  periodoCodigo: string;
  secciones: SeccionReporte[];
  totalVacantes: number;
  totalMatriculados: number;
  ocupacion: number;
}

/** Filtros del reporte. curso y docente son opcionales (null = todos). */
export interface FiltrosReporte {
  periodoId: number;
  cursoId: number | null;
  docenteId: number | null;
}
