# EduMatrícula – Frontend

Aplicación web (SPA) de **EduMatrícula**, el sistema de matrícula y registro de notas del Instituto de Educación Superior Privado Computron (Los Olivos, Lima).

Proyecto del curso IS303 Open Source Software (UPC, ciclo 2026-25).

- Backend (API REST en Spring Boot): [edumatricula-be](https://github.com/J-Roque/edumatricula-be)
- Licencia: [Apache 2.0](LICENSE)

## Tecnologías

| Tecnología | Versión | Uso |
|---|---|---|
| Angular | 22.x | SPA con componentes standalone y formularios reactivos |
| Angular Material | 22.x | Componentes de interfaz |
| TypeScript y RxJS | Incluidos en Angular 22 | Tipado y llamadas HTTP |
| SCSS | — | Estilos |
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
| `npm run build` | Genera la versión de producción en `dist/` |

Para que la aplicación funcione completa, el backend debe estar corriendo. Ver las instrucciones en el repositorio [edumatricula-be](https://github.com/J-Roque/edumatricula-be).

## Estructura de carpetas

```
src/app/
├── core/        Servicios únicos, guards, interceptores y autenticación
├── shared/      Componentes, pipes y modelos reutilizables
└── features/    Una carpeta por funcionalidad (auth, matrícula, notas, etc.)
src/environments/  URL base de la API para desarrollo y producción
```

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
| `chore:` | Configuración o mantenimiento | `chore: agrega Angular Material` |
| `ci:` | Integración continua | `ci: agrega análisis de SonarQube` |

## Reglas del equipo

- No subir `node_modules`, `.angular`, `dist`, contraseñas, claves ni URLs reales de servidores.
- Antes de integrar en `develop`, ejecutar `npm test -- --watch=false` y comprobar que todas las pruebas pasen.

## Equipo

| Integrante | Rol | Historias de usuario |
|---|---|---|
| Villafuerte Rosales, Camila | Product Owner y desarrolladora backend | HU02, HU03, HU12 |
| Roque Ccoa, Johel | Scrum Master y desarrollador backend | HU04, HU05, HU06 |
| Utrilla Mestanza, Stephano Matías | Desarrollador frontend | HU01, HU07, HU10 |
| Prado Tenorio, Alvaro | Desarrollador full stack y QA | HU08, HU09, HU11 |

## Licencia

Este proyecto se distribuye bajo la licencia [Apache 2.0](LICENSE).
