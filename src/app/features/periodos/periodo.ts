export type { Periodo } from '../matricula/oferta';

export interface DatosPeriodo {
  codigo: string;
  inicioMatricula: string;
  finMatricula: string;
  finRetiro: string;
  maxCreditos: number;
}

export function formatearFecha(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-');
  return `${dia}/${mes}/${anio}`;
}
