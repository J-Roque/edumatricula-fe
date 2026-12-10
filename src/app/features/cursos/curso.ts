export interface CursoResumen {
  id: number;
  codigo: string;
  nombre: string;
}

export interface Curso extends CursoResumen {
  creditos: number;
  activo: boolean;
  prerrequisitos: CursoResumen[];
}

export interface DatosCurso {
  codigo: string;
  nombre: string;
  creditos: number;
}
