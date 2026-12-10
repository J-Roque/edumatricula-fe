import { Route, Routes } from '@angular/router';
import { autenticadoGuard, invitadoGuard, rolGuard } from './core/auth/auth.guards';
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

export const routes: Routes = [
  {
    path: 'login',
    title: 'Iniciar sesión',
    canActivate: [invitadoGuard],
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: '',
    component: Layout,
    canActivate: [autenticadoGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'inicio' },
      {
        path: 'inicio',
        title: 'Inicio',
        loadComponent: () => import('./features/inicio/inicio').then((m) => m.Inicio),
      },
      {
        path: 'secretaria',
        canActivate: [rolGuard('SECRETARIA')],
        children: [
          {
            path: 'estudiantes',
            title: 'Estudiantes',
            loadComponent: () =>
              import('./features/estudiantes/estudiantes').then((m) => m.Estudiantes),
          },
          {
            path: 'docentes',
            title: 'Docentes',
            loadComponent: () => import('./features/docentes/docentes').then((m) => m.Docentes),
          },
          {
            path: 'cursos',
            title: 'Cursos',
            loadComponent: () => import('./features/cursos/cursos').then((m) => m.Cursos),
          },
          {
            path: 'periodos',
            title: 'Periodos',
            loadComponent: () => import('./features/periodos/periodos').then((m) => m.Periodos),
          },
          {
            path: 'secciones',
            title: 'Secciones y horarios',
            loadComponent: () => import('./features/secciones/secciones').then((m) => m.Secciones),
          },
          {
            path: 'reportes',
            title: 'Reporte de matriculados',
            loadComponent: () => import('./features/reportes/reportes').then((m) => m.Reportes),
          },
        ],
      },
      {
        path: 'docente',
        canActivate: [rolGuard('DOCENTE')],
        children: [
          {
            path: 'secciones',
            title: 'Registro de notas',
            loadComponent: () =>
              import('./features/registro-notas/registro-notas').then((m) => m.RegistroNotas),
          },
        ],
      },
      {
        path: 'estudiante',
        canActivate: [rolGuard('ESTUDIANTE')],
        children: [
          {
            path: 'matricula',
            title: 'Matrícula',
            loadComponent: () => import('./features/matricula/matricula').then((m) => m.Matricula),
          },
          {
            path: 'horario',
            title: 'Mi horario',
            loadComponent: () => import('./features/horario/horario').then((m) => m.Horario),
          },
          {
            path: 'notas',
            title: 'Mis notas',
            loadComponent: () => import('./features/mis-notas/mis-notas').then((m) => m.MisNotas),
          },
        ],
      },
    ],
  },
  {
    path: '**',
    title: 'Página no encontrada',
    loadComponent: () =>
      import('./features/no-encontrada/no-encontrada').then((m) => m.NoEncontrada),
  },
];
