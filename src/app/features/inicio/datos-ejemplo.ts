// Datos de ejemplo para la página de inicio. No vienen de la API: solo muestran cómo se ven los componentes.

export type Periodo = 'Semestre' | 'Año';

export interface Matricula {
  codigo: string;
  estudiante: string;
  curso: string;
  seccion: string;
  fecha: string;
  estado: 'MATRICULADA' | 'PENDIENTE' | 'RETIRADA';
}

export interface OcupacionPrograma {
  programa: string;
  matriculados: number;
  vacantes: number;
}

export const OCUPACION_EJEMPLO: OcupacionPrograma[] = [
  { programa: 'Gastronomía', matriculados: 186, vacantes: 210 },
  { programa: 'Gestión Administrativa', matriculados: 142, vacantes: 180 },
  { programa: 'Contabilidad', matriculados: 121, vacantes: 150 },
  { programa: 'Administración de Negocios Internacionales', matriculados: 88, vacantes: 120 },
];

export const MATRICULAS_EJEMPLO: Matricula[] = [
  { codigo: 'M-1254', estudiante: 'Ana Quispe', curso: 'Cocina peruana I', seccion: 'GA-101', fecha: '02/03/2026', estado: 'MATRICULADA' },
  { codigo: 'M-1253', estudiante: 'Luis Mendoza', curso: 'Contabilidad general', seccion: 'CO-201', fecha: '02/03/2026', estado: 'MATRICULADA' },
  { codigo: 'M-1252', estudiante: 'Rosa Huamán', curso: 'Comercio exterior', seccion: 'AN-110', fecha: '01/03/2026', estado: 'PENDIENTE' },
  { codigo: 'M-1251', estudiante: 'Carlos Vega', curso: 'Ofimática', seccion: 'GA-120', fecha: '01/03/2026', estado: 'MATRICULADA' },
  { codigo: 'M-1250', estudiante: 'María Torres', curso: 'Panadería básica', seccion: 'GA-105', fecha: '28/02/2026', estado: 'RETIRADA' },
  { codigo: 'M-1249', estudiante: 'Jorge Salas', curso: 'Costos', seccion: 'CO-210', fecha: '28/02/2026', estado: 'MATRICULADA' },
  { codigo: 'M-1248', estudiante: 'Lucía Paredes', curso: 'Marketing internacional', seccion: 'AN-115', fecha: '27/02/2026', estado: 'MATRICULADA' },
  { codigo: 'M-1247', estudiante: 'Pedro Ramos', curso: 'Gestión de almacenes', seccion: 'GA-130', fecha: '27/02/2026', estado: 'PENDIENTE' },
  { codigo: 'M-1246', estudiante: 'Elena Castro', curso: 'Tributación', seccion: 'CO-220', fecha: '26/02/2026', estado: 'MATRICULADA' },
  { codigo: 'M-1245', estudiante: 'Diego Flores', curso: 'Logística internacional', seccion: 'AN-120', fecha: '26/02/2026', estado: 'MATRICULADA' },
  { codigo: 'M-1244', estudiante: 'Sofía Rojas', curso: 'Repostería', seccion: 'GA-108', fecha: '25/02/2026', estado: 'MATRICULADA' },
  { codigo: 'M-1243', estudiante: 'Andrés Chávez', curso: 'Contabilidad general', seccion: 'CO-201', fecha: '25/02/2026', estado: 'RETIRADA' },
];
