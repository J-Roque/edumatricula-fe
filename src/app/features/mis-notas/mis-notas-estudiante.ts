export type CondicionAcademica = 'APROBADO' | 'DESAPROBADO' | 'EN_CURSO';

/** Nota de una evaluación. valor es null si el docente todavía no la registra. */
export interface NotaEvaluacion {
  evaluacionId: number;
  nombreEvaluacion: string;
  /** Porcentaje del promedio (las evaluaciones de un curso suman 100). */
  peso: number;
  valor: number | null;
}

export interface CursoNotas {
  matriculaId: number;
  codigoCurso: string;
  nombreCurso: string;
  creditos: number;
  seccion: string;
  evaluaciones: NotaEvaluacion[];
  /** null mientras falte alguna nota (condición EN_CURSO). */
  promedioPonderado: number | null;
  /** Promedio redondeado de 0 a 20; null mientras falte alguna nota. */
  promedio: number | null;
  condicion: CondicionAcademica;
}

/** Respuesta de GET /api/estudiantes/me/notas: cursos del periodo abierto. */
export interface MisNotasEstudiante {
  codigoEstudiante: string;
  nombreCompleto: string;
  /** Vacío si el estudiante no tiene matrículas en un periodo abierto. */
  periodo: string;
  cursos: CursoNotas[];
}
