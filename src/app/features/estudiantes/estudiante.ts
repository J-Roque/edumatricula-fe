export interface Estudiante {
  id: number;
  codigo: string;
  nombres: string;
  apellidos: string;
  dni: string;
  correo: string;
  carrera: string;
  telefono: string;
  correo_per: string;
  activo: boolean;
}

export interface DatosEstudiante {
  nombres: string;
  apellidos: string;
  dni: string;
  correo: string;
  carrera: string;
  telefono: string;
  correo_per: string;
  passwordInicial?: string;
}
