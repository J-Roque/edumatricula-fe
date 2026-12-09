import type { BloqueHorario, DiaSemana } from '../matricula/oferta';

export type { BloqueHorario, DiaSemana };

export interface Seccion {
  id: number;
  codigo: string;
  periodoId: number;
  periodoCodigo: string;
  cursoId: number;
  cursoCodigo: string;
  cursoNombre: string;
  creditos: number;
  docenteId: number;
  docenteNombre: string;
  vacantes: number;
  aula: string | null;
  horarios: BloqueHorario[];
}

export interface DatosSeccion {
  periodoId: number;
  cursoId: number;
  docenteId: number;
  codigo: string;
  vacantes: number;
  aula: string;
  horarios: BloqueHorario[];
}

export interface CursoOpcion {
  id: number;
  codigo: string;
  nombre: string;
  creditos: number;
  activo: boolean;
}

export const DIAS: { valor: DiaSemana; etiqueta: string }[] = [
  { valor: 'LUNES', etiqueta: 'Lunes' },
  { valor: 'MARTES', etiqueta: 'Martes' },
  { valor: 'MIERCOLES', etiqueta: 'Miércoles' },
  { valor: 'JUEVES', etiqueta: 'Jueves' },
  { valor: 'VIERNES', etiqueta: 'Viernes' },
  { valor: 'SABADO', etiqueta: 'Sábado' },
];

export function formatearBloque(bloque: BloqueHorario): string {
  const dia =
    DIAS.find((d) => d.valor === bloque.diaSemana)?.etiqueta.slice(0, 3) ?? bloque.diaSemana;
  return `${dia} ${bloque.horaInicio.slice(0, 5)}–${bloque.horaFin.slice(0, 5)}`;
}
