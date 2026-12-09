export type DiaSemana = 'LUNES' | 'MARTES' | 'MIERCOLES' | 'JUEVES' | 'VIERNES' | 'SABADO';

/** Periodo con la matrícula abierta hoy (GET /api/periodos/vigente). Las fechas llegan como "2027-03-01". */
export interface Periodo {
  id: number;
  codigo: string;
  inicioMatricula: string;
  finMatricula: string;
  finRetiro: string;
  maxCreditos: number;
  estado: 'ABIERTO' | 'CERRADO';
}

/** Bloque de clase de una sección. Las horas llegan como "08:00:00". */
export interface BloqueHorario {
  diaSemana: DiaSemana;
  horaInicio: string;
  horaFin: string;
}

/** Sección que el estudiante puede elegir (GET /api/periodos/{id}/oferta). */
export interface OfertaSeccion {
  seccionId: number;
  seccionCodigo: string;
  cursoId: number;
  cursoCodigo: string;
  cursoNombre: string;
  creditos: number;
  docenteNombre: string;
  aula: string;
  vacantes: number;
  disponibles: number;
  /** Códigos de los cursos que se deben aprobar antes. */
  prerrequisitos: string[];
  horarios: BloqueHorario[];
  /** true si el estudiante ya está matriculado en esta sección. */
  matriculado: boolean;
  /** Id de la matrícula del estudiante en esta sección; null si no está matriculado. */
  matriculaId: number | null;
}

/** Matrícula registrada (respuesta de POST /api/matriculas). */
export interface MatriculaRegistrada {
  id: number;
  seccionId: number;
  seccionCodigo: string;
  cursoCodigo: string;
  cursoNombre: string;
  creditos: number;
  fecha: string;
  estado: string;
}
