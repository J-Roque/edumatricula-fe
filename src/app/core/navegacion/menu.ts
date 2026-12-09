import { NombreIcono } from '../../shared/ui/icono/icono';
import { Rol } from '../modelos/rol';

export interface OpcionMenu {
  etiqueta: string;
  ruta: string;
  icono: NombreIcono;
}

const INICIO: OpcionMenu = { etiqueta: 'Inicio', ruta: '/inicio', icono: 'inicio' };

/**
 * Opciones del menú lateral para cada rol (Tabla 8 del informe).
 * Quien agregue una pantalla nueva debe agregar aquí su opción y su ruta en app.routes.ts.
 */
export const MENU_POR_ROL: Record<Rol, OpcionMenu[]> = {
  SECRETARIA: [
    INICIO,
    { etiqueta: 'Estudiantes', ruta: '/secretaria/estudiantes', icono: 'usuarios' },
    { etiqueta: 'Docentes', ruta: '/secretaria/docentes', icono: 'usuario' },
    { etiqueta: 'Cursos', ruta: '/secretaria/cursos', icono: 'libro' },
    { etiqueta: 'Periodos', ruta: '/secretaria/periodos', icono: 'calendario' },
    { etiqueta: 'Secciones', ruta: '/secretaria/secciones', icono: 'capas' },
    { etiqueta: 'Reportes', ruta: '/secretaria/reportes', icono: 'grafico' },
  ],
  DOCENTE: [INICIO, { etiqueta: 'Mis secciones', ruta: '/docente/secciones', icono: 'notas' }],
  ESTUDIANTE: [
    INICIO,
    { etiqueta: 'Matrícula', ruta: '/estudiante/matricula', icono: 'matricula' },
    { etiqueta: 'Mi horario', ruta: '/estudiante/horario', icono: 'reloj' },
    { etiqueta: 'Mis notas', ruta: '/estudiante/notas', icono: 'notas' },
  ],
};
