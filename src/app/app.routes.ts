import { Route, Routes } from '@angular/router';
import { Layout } from './core/layout/layout';

/**
 * Ruta provisional para una pantalla que todavía no existe.
 * Al desarrollar la tarea, reemplazar pendiente(...) por la ruta con el componente real.
 */
function pendiente(path: string, titulo: string, tarea: string, responsable: string): Route {
  return {
    path,
    title: titulo,
    data: { titulo, tarea, responsable },
    loadComponent: () =>
      import('./features/pendiente/pagina-pendiente').then((m) => m.PaginaPendiente),
  };
}

/**
 * Rutas de la aplicación, agrupadas por rol (Tabla 8 del informe).
 * Los guards por rol y la ruta /login se agregan en la tarea T02.
 */
export const routes: Routes = [
  {
    path: '',
    component: Layout,
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      {
        path: 'inicio',
        title: 'Inicio',
        loadComponent: () => import('./features/inicio/inicio').then((m) => m.Inicio),
      },
      {
        path: 'secretaria',
        children: [
          pendiente('estudiantes', 'Estudiantes', 'T04', 'Villafuerte'),
          pendiente('docentes', 'Docentes', 'T10', 'Villafuerte'),
          pendiente('cursos', 'Cursos', 'T06', 'Villafuerte'),
          pendiente('periodos', 'Periodos', 'T08', 'Prado'),
          pendiente('secciones', 'Secciones y horarios', 'T08', 'Prado'),
          pendiente('reportes', 'Reporte de matriculados', 'T27', 'Utrilla'),
        ],
      },
      {
        path: 'docente',
        children: [pendiente('secciones', 'Registro de notas', 'T21', 'Prado')],
      },
      {
        path: 'estudiante',
        children: [
          pendiente('matricula', 'Matrícula', 'T15', 'Utrilla'),
          pendiente('horario', 'Mi horario', 'T19', 'Utrilla'),
          pendiente('notas', 'Mis notas', 'T24', 'Utrilla'),
        ],
      },
    ],
  },
  {
    path: '**',
    title: 'Página no encontrada',
    loadComponent: () => import('./features/no-encontrada/no-encontrada').then((m) => m.NoEncontrada),
  },
];
