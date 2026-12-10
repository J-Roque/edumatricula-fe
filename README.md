# EduMatrícula – Frontend

Aplicación web (SPA) de **EduMatrícula**, el sistema de matrícula y registro de notas del Instituto de Educación Superior Privado Computron (Los Olivos, Lima).

Proyecto del curso IS303 Open Source Software (UPC, ciclo 2026-25).

- Backend (API REST en Spring Boot): [edumatricula-be](https://github.com/J-Roque/edumatricula-be)
- Licencia: [Apache 2.0](LICENSE)

## Tecnologías

| Tecnología | Versión | Uso |
|---|---|---|
| Angular | 22.x | SPA con componentes standalone y formularios reactivos |
| TypeScript y RxJS | Incluidos en Angular 22 | Tipado y llamadas HTTP |
| SCSS | — | Estilos propios (sin librerías de componentes) |
| Vitest | Incluido en Angular CLI | Pruebas unitarias y de componentes |

## Requisitos

- Node.js `^22.22.3`, `^24.15.0` o `>=26.0.0` (lo exige Angular 22)
- npm 10 o superior
- Git

## Cómo levantar el proyecto

1. Clonar el repositorio y entrar a la carpeta:

   ```bash
   git clone https://github.com/J-Roque/edumatricula-fe.git
   cd edumatricula-fe
   ```

2. Instalar las dependencias:

   ```bash
   npm install
   ```

3. Iniciar el servidor de desarrollo y abrir `http://localhost:4200/`:

   ```bash
   npm start
   ```

Otros comandos:

| Comando | Qué hace |
|---|---|
| `npm test` | Ejecuta las pruebas con Vitest (modo observación) |
| `npm test -- --watch=false` | Ejecuta las pruebas una sola vez |
| `npm run test:cobertura` | Ejecuta las pruebas y mide la cobertura (meta: 95 %, Tabla 10 del informe). El reporte queda en `coverage/edumatricula-fe/index.html` |
| `npm run build` | Genera la versión de producción en `dist/` |

Para que la aplicación funcione completa, el backend debe estar corriendo. Ver las instrucciones en el repositorio [edumatricula-be](https://github.com/J-Roque/edumatricula-be).

El `Dockerfile` construye la versión de producción y la sirve con nginx, que redirige `/api` al contenedor de la API. El sistema completo se levanta con el `docker-compose.yml` del backend (sección *Sistema completo con Docker* de su README).

## Estructura de carpetas

```
src/
├── styles.scss          Importa el sistema de diseño
├── styles/              Variables (_tokens), base, botones, formularios, tablas y utilidades
├── environments/        URL base de la API (desarrollo y producción)
└── app/
    ├── core/            Lo que existe una sola vez
    │   ├── auth/        Sesión: AuthService, interceptor JWT y guards por rol
    │   ├── modelos/     Rol y nombres de los roles
    │   ├── navegacion/  Menú por rol, NavegacionService y título de la pestaña
    │   └── layout/      Marco de las pantallas: menú lateral y barra superior
    ├── shared/ui/       Componentes reutilizables (ver la tabla de abajo)
    └── features/        Una carpeta por pantalla: login, inicio, pendiente, no-encontrada…
```

## Diseño

La interfaz sigue la línea visual de la demo de [primeng.dev](https://primeng.dev/) (tema Aura: verde esmeralda,
grises pizarra, bloques planos con borde), pero **sin instalar PrimeNG, Angular Material ni Tailwind**: todo está
hecho con SCSS propio.

- Todos los colores, espacios, radios y sombras están en `src/styles/_tokens.scss` como variables CSS
  (`var(--primario)`, `var(--espacio-4)`, `var(--borde)`…). No escribir colores ni medidas sueltas en los componentes.
- Clases globales listas para usar:

| Clase | Uso |
|---|---|
| `boton` + `boton--primario`, `--secundario`, `--contorno`, `--texto`, `--peligro`, `--sm`, `--icono` | Botones |
| `segmentado` | Grupo de opciones excluyentes (botones con `aria-pressed`) |
| `control` | `input`, `select` y `textarea`; se pinta en rojo si es inválido y fue tocado |
| `buscador` | Caja de búsqueda con ícono |
| `tabla-contenedor` + `tabla` | Tablas de datos |
| `encabezado`, `encabezado__titulo`, `encabezado__icono`, `encabezado__textos`, `encabezado__acciones` | Encabezado de cada pantalla |
| `rejilla rejilla--4`, `rejilla rejilla--principal` | Rejillas de tarjetas |

Componentes de `shared/ui`:

| Componente | Para qué sirve |
|---|---|
| `<app-icono nombre="usuarios" />` | Íconos SVG propios (lista en `icono.ts`) |
| `<app-tarjeta titulo subtitulo>` | Bloque con borde; acepta `[tarjeta-acciones]` y `[tarjeta-pie]` |
| `<app-tarjeta-resumen etiqueta valor icono color>` | Indicador con color (`verde`, `azul`, `violeta`, `naranja`) |
| `<app-insignia tono="exito">` | Estado: `exito`, `aviso`, `peligro`, `info`, `neutro` |
| `<app-campo etiqueta para error obligatorio>` | Etiqueta, ayuda y mensaje de error de un control |
| `<app-paginador [total] [tamano] [(pagina)]>` | Paginación de tablas |
| `<app-dialogo-confirmacion [abierto] titulo mensaje [peligroso]>` | Confirmar acciones (retirar, eliminar…) |
| `NotificacionService` | Avisos: `exito()`, `error()`, `info()` |

La página `features/inicio` usa todos estos componentes con datos de ejemplo y sirve de referencia.

## Menú y rutas

- El menú de cada rol está en `core/navegacion/menu.ts`. Al crear una pantalla nueva, agregar su opción ahí.
- Las rutas están en `app.routes.ts`. Las pantallas que aún no existen usan `pendiente(ruta, título, tarea, responsable)`,
  que muestra una página provisional. Al desarrollar la tarea, reemplazar esa línea por la ruta real:

  ```ts
  // antes
  pendiente('estudiantes', 'Estudiantes', 'T04', 'Villafuerte'),
  // después
  { path: 'estudiantes', title: 'Estudiantes', loadComponent: () => import('./features/estudiantes/estudiantes').then((m) => m.Estudiantes) },
  ```

- Inicio de sesión: `core/auth`. `AuthService` guarda el token y el rol, el interceptor agrega
  `Authorization: Bearer` a cada petición a la API (con 401 cierra la sesión) y las rutas se protegen con
  `autenticadoGuard` y `rolGuard('SECRETARIA')`, `rolGuard('DOCENTE')` o `rolGuard('ESTUDIANTE')`.
- Cuenta de desarrollo: la que crea el backend al arrancar (`SECRETARIA_CORREO` y `SECRETARIA_CONTRASENA`
  en su `application.properties`).
- La URL de la API se toma de `environment.apiUrl` (`http://localhost:8080/api` en desarrollo).

## Flujo de trabajo con Git

Ramas:

- `main`: versiones estables. Solo el Scrum Master integra `develop` en `main` al cierre de cada sprint.
- `develop`: integra el trabajo del sprint.
- `feature/HUxx-nombre`: una rama por historia de usuario, creada desde `develop`. Ejemplo: `feature/HU02-estudiantes`.
- `chore/nombre`: configuración o tareas que no son una historia. Ejemplo: `chore/estructura-base`.

Pasos para trabajar una historia:

1. Actualizar `develop` y crear la rama de la historia:

   ```bash
   git checkout develop
   git pull
   git checkout -b feature/HU02-estudiantes
   ```

2. Programar y hacer commits pequeños (ver la convención más abajo):

   ```bash
   git add .
   git commit -m "feat: agrega formulario de registro de estudiantes"
   git push -u origin feature/HU02-estudiantes
   ```

3. Cuando la historia funcione y sus pruebas pasen, integrarla en `develop`:

   ```bash
   git checkout develop
   git pull
   git merge feature/HU02-estudiantes
   git push
   ```

   Si aparece un conflicto, avisar al equipo antes de resolverlo para no borrar el trabajo de otro integrante.

## Convención de commits

Cada mensaje empieza con un prefijo que indica el tipo de cambio:

| Prefijo | Cuándo se usa | Ejemplo |
|---|---|---|
| `feat:` | Nueva funcionalidad | `feat: agrega pantalla de matrícula` |
| `fix:` | Corrección de un error | `fix: corrige validación de nota mayor a 20` |
| `test:` | Pruebas | `test: agrega pruebas del servicio de autenticación` |
| `docs:` | Documentación | `docs: actualiza README` |
| `chore:` | Configuración o mantenimiento | `chore: agrega estructura base` |
| `ci:` | Integración continua | `ci: agrega análisis de SonarQube` |

## Reglas del equipo

- No subir `node_modules`, `.angular`, `dist`, contraseñas, claves ni URLs reales de servidores.
- Antes de integrar en `develop`, ejecutar `npm test -- --watch=false` y comprobar que todas las pruebas pasen.
- Cada pantalla, servicio o guard nuevo llega con sus pruebas. `npm run test:cobertura` falla si la cobertura baja del 95 %.

## Equipo

| Integrante | Rol | Historias de usuario |
|---|---|---|
| Villafuerte Rosales, Camila | Product Owner y desarrolladora backend | HU02, HU03, HU12 |
| Roque Ccoa, Johel | Scrum Master y desarrollador backend | HU04, HU05, HU06 |
| Utrilla Mestanza, Stephano Matías | Desarrollador frontend | HU01, HU07, HU10 |
| Prado Tenorio, Alvaro | Desarrollador full stack y QA | HU08, HU09, HU11 |

## Licencia

Este proyecto se distribuye bajo la licencia [Apache 2.0](LICENSE).
