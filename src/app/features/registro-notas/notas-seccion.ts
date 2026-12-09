export interface Evaluacion {
  id: number;
  nombre: string;
  peso: number;
}

export interface EstudianteMatriculado {
  matriculaId: number;
  estudianteId: number;
  codigo: string;
  nombres: string;
  apellidos: string;
}

export interface Nota {
  id: number;
  matriculaId: number;
  evaluacionId: number;
  valor: number;
}

export interface NotasSeccion {
  seccionId: number;
  evaluaciones: Evaluacion[];
  estudiantes: EstudianteMatriculado[];
  notas: Nota[];
}

export interface DatosEvaluacion {
  nombre: string;
  peso: number;
}

export interface DatosNota {
  matriculaId: number;
  evaluacionId: number;
  valor: number;
}

export function claveNota(matriculaId: number, evaluacionId: number): string {
  return `${matriculaId}-${evaluacionId}`;
}

/** Devuelve el mensaje de error de una nota escrita, o null si es válida o está vacía. */
export function validarNota(texto: string): string | null {
  const limpio = texto.trim();
  if (limpio === '') return null;
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(limpio)) return 'Escribe un número con hasta dos decimales';
  const valor = Number(limpio);
  if (valor < 0 || valor > 20) return 'La nota debe estar entre 0 y 20';
  return null;
}
