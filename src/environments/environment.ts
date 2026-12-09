// Configuración de producción. En el despliegue con Docker la API se sirve en la misma dirección, bajo /api.
export const environment = {
  production: true,
  apiUrl: '/api',
};
