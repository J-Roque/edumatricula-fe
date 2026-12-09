export interface Docente {
  id: number;
  nombres: string;
  apellidos: string;
  especialidad: string;
  correo: string;
  telefono: string;
  correo_per: string;
  activo: boolean;
}

export interface DatosDocente {
  nombres: string;
  apellidos: string;
  especialidad: string;
  correo: string;
  telefono: string;
  correo_per: string;
  passwordInicial?: string;
}
