import { Rol } from '../modelos/rol';

export interface Sesion {
  token: string;
  rol: Rol;
  correo: string;
  expira: number;
}

export interface RespuestaLogin {
  token: string;
  rol: Rol;
}

interface DatosToken {
  sub: string;
  exp: number;
}

export function leerToken(token: string): DatosToken {
  const parte = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
  const json = decodeURIComponent(
    Array.from(atob(parte), (c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''),
  );
  return JSON.parse(json) as DatosToken;
}
