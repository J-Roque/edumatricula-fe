export function tokenDePrueba(correo: string, minutos = 60): string {
  const base64 = (datos: object) =>
    btoa(JSON.stringify(datos)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const exp = Math.floor(Date.now() / 1000) + minutos * 60;
  return `${base64({ alg: 'HS256' })}.${base64({ sub: correo, exp })}.firma`;
}
