import type { BloqueHorario } from '../matricula/oferta';

export interface CursoHorario {
  codigoCurso: string;
  nombreCurso: string;
  creditos: number;
  seccion: string;
  aula: string | null;
  docente: string;
  horarios: BloqueHorario[];
}

export interface HorarioEstudiante {
  codigoEstudiante: string;
  nombreCompleto: string;
  dni: string;
  carrera: string;
  periodo: string;
  totalCreditos: number;
  cursos: CursoHorario[];
}
