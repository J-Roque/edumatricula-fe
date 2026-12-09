/** Roles del sistema. Son los mismos que devuelve la API en el inicio de sesión. */
export type Rol = 'SECRETARIA' | 'DOCENTE' | 'ESTUDIANTE';

export const NOMBRE_ROL: Record<Rol, string> = {
  SECRETARIA: 'Secretaría académica',
  DOCENTE: 'Docente',
  ESTUDIANTE: 'Estudiante',
};
