# ReservasAPI

API REST para reservar espacios (salas, aulas, laboratorios) sin cruces de horario, con usuarios, roles y un frontend sencillo. Proyecto del curso **Programación V – Backend** (UNIAJC).

| | |
|---|---|
| **API publicada** | _pendiente: URL de Render_ |
| **Documentación (Swagger)** | `<URL de la API>/api-docs` — en local: http://localhost:3000/api-docs |
| **Repositorio** | https://github.com/jpalechorn/reservas-api |

## Integrantes

| Integrante | Usuario de GitHub |
|---|---|
| Jarol David Palechor | [@jpalechorn](https://github.com/jpalechorn) |
| Jhovanny Rodríguez | [@jhovannyrodriguez1983](https://github.com/jhovannyrodriguez1983) |
| Aderson Rentería | [@arenterias95](https://github.com/arenterias95) |

## Tecnologías

| Componente | Tecnología |
|---|---|
| Lenguaje | TypeScript |
| Servidor | Express 5 |
| ORM | Prisma 6 |
| Base de datos | PostgreSQL 16 (Docker) |
| Autenticación | JWT (`jsonwebtoken`) y `bcryptjs` |
| Validación | Zod 4 |
| Seguridad | `helmet`, `cors`, `express-rate-limit` |
| Documentación | Swagger / OpenAPI 3 (`swagger-jsdoc`, `swagger-ui-express`) |
| Pruebas | Jest + Supertest (automáticas), Postman |
| Despliegue | Docker, GitHub Actions, Render |
| Frontend | HTML, CSS y JavaScript sin frameworks |

## Cómo correrlo desde cero

Requisitos: Node.js 22, Docker Desktop y Git.

```bash
git clone https://github.com/jpalechorn/reservas-api.git
cd reservas-api
npm install
cp .env.example .env            # en PowerShell: Copy-Item .env.example .env
```

Editar `.env`: poner una clave en `POSTGRES_PASSWORD`, la misma clave y el puerto **5433** en `DATABASE_URL`, y una cadena larga en `JWT_SECRET`.

```bash
docker compose up -d db         # PostgreSQL en el puerto 5433
npx prisma migrate dev          # crea las tablas
npm run seed                    # usuarios y espacios de prueba
npm run dev                     # API en http://localhost:3000
```

Comprobar: `http://localhost:3000/health` responde `{ "status": "ok" }` y `http://localhost:3000/api-docs` muestra la documentación.

**Todo con Docker (API + base):** `docker compose up -d --build`. La API aplica las migraciones sola al arrancar. Los datos de prueba se cargan desde el equipo con `npm run seed` (la base sigue publicada en el puerto 5433). Si el puerto 3000 está ocupado, poner `API_PORT=3002` en el `.env`.

**Frontend:** abrir `frontend/index.html` con Live Server (VS Code) en el puerto 5500. La dirección de la API está en `frontend/config.js`.

### Variables de entorno

| Variable | Obligatoria | Descripción |
|---|---|---|
| `DATABASE_URL` | Sí | Conexión a PostgreSQL que usa Prisma |
| `JWT_SECRET` | Sí | Clave con la que se firman los tokens |
| `JWT_EXPIRES_IN` | No | Vigencia del token. Por defecto `8h` |
| `PORT` | No | Puerto de la API. Por defecto `3000` |
| `NODE_ENV` | No | `production` oculta el `stack` de los errores 500 y activa `trust proxy` |
| `CORS_ORIGIN` | Sí, para el frontend | Páginas que pueden usar la API, separadas por coma |
| `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` | Solo con Docker | Credenciales del contenedor de PostgreSQL |
| `DATABASE_URL_TEST` | No | Base para `npm test`; debe terminar en `_test`. Si falta, se usa `reservas_test` en el mismo servidor |
| `API_PORT` | No | Puerto del equipo donde Docker publica la API. Por defecto `3000` |

Si falta `DATABASE_URL` o `JWT_SECRET`, la API no arranca y la consola dice cuál falta.

### Scripts

| Script | Uso |
|---|---|
| `npm run dev` | Servidor en desarrollo; se reinicia al guardar |
| `npm run build` | Compila TypeScript a `dist/` |
| `npm start` | Ejecuta la versión compilada |
| `npm run seed` | Crea o actualiza los usuarios y espacios de prueba (se puede repetir) |
| `npm test` | Corre las pruebas automáticas contra la base de prueba |

## Usuarios de prueba

Los crea `npm run seed`. Solo para desarrollo.

| Rol | Correo | Contraseña |
|---|---|---|
| ADMIN | admin@reservas.com | Admin123* |
| OWNER | owner1@reservas.com | OwnerPrueba123* |
| OWNER | owner2@reservas.com | OwnerPrueba123* |
| CLIENT | cliente@reservas.com | ClientePrueba123* |

El seed también crea cuatro espacios (dos de cada propietario).

## Rutas

| Método | Ruta | Descripción | Acceso |
|---|---|---|---|
| GET | `/health` | Estado del servidor | Público |
| POST | `/api/auth/register` | Registrarse (siempre queda como `CLIENT`) | Público |
| POST | `/api/auth/login` | Iniciar sesión; devuelve `token` y `user` | Público (10 intentos fallidos cada 15 min) |
| GET | `/api/spaces?search=&type=&page=&limit=` | Listar espacios con búsqueda y paginación; el total va en la cabecera `X-Total-Count` | Público |
| GET | `/api/spaces/:id` | Un espacio | Público |
| GET | `/api/spaces/:id/reservas` | Horarios ocupados de un espacio (sin decir quién reservó) | Público |
| GET | `/api/spaces/mios` | Espacios del usuario autenticado | Autenticado |
| POST | `/api/spaces` | Crear un espacio (el dueño sale del token) | `OWNER`, `ADMIN` |
| PUT | `/api/spaces/:id` | Editar un espacio | `OWNER` (solo los suyos), `ADMIN` |
| DELETE | `/api/spaces/:id` | Eliminar un espacio | `ADMIN` |
| POST | `/api/reservations` | Reservar un espacio | Autenticado |
| GET | `/api/reservations/mias` | Mis reservas | Autenticado |
| PATCH | `/api/reservations/:id/cancelar` | Cancelar una reserva | Quien la hizo, o `ADMIN` |

Las rutas protegidas reciben `Authorization: Bearer TOKEN`. En `/api-docs`: hacer login, copiar el token y pegarlo en **Authorize**.

Ejemplo de reserva:

```json
POST /api/reservations
{ "spaceId": 1, "startsAt": "2026-12-15T08:00:00-05:00", "endsAt": "2026-12-15T10:00:00-05:00" }
```

Búsqueda: `GET /api/spaces?search=sala&page=1&limit=5` busca en el nombre y la ubicación sin importar mayúsculas. `page` empieza en 1 y `limit` va de 1 a 50 (20 por defecto).

## Regla de negocio: reservas sin cruces

Un espacio no puede tener dos reservas **confirmadas** cuyos horarios se crucen. Dos horarios se cruzan si uno empieza antes de que el otro termine, y viceversa; una reserva que termina a las 10:00 y otra que empieza a las 10:00 sí se permiten.

- Si se cruza, la API responde `409 RESERVATION_OVERLAP` y en `details` dice con qué reserva choca.
- La revisión y la creación ocurren en una transacción que bloquea el espacio (`SELECT ... FOR UPDATE`): si dos personas piden el mismo horario al mismo tiempo, solo una lo consigue.
- Una reserva no puede estar en el pasado, terminar antes de empezar ni durar más de 8 horas (`400 VALIDATION_ERROR`).
- Al cancelarla queda `CANCELLED` y el horario se libera. Solo la cancela quien la hizo o un `ADMIN` (`403 NOT_RESERVATION_OWNER`).
- Un espacio con reservas no se puede eliminar (`409 RELATION_CONFLICT`).

## Roles y permisos

| Rol | Puede |
|---|---|
| `CLIENT` | Consultar espacios, reservar y cancelar sus reservas. Es el rol de quien se registra |
| `OWNER` | Lo del cliente, y además crear espacios y editar los suyos |
| `ADMIN` | Todo: editar y eliminar cualquier espacio, cancelar cualquier reserva |

Orden de cada ruta: `requireAuth` (¿quién eres? → 401) → `requireRole` (¿tu rol puede? → 403) → `validate` (¿los datos sirven? → 400) → controlador → service (¿eres el dueño? → 403; ¿existe? → 404).

## Errores

Todos los errores tienen el mismo formato:

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Datos de entrada invalidos", "details": [ { "campo": "capacity", "mensaje": "capacity debe ser mayor que 0" } ] } }
```

La tabla completa de códigos (400, 401, 403, 404, 409, 413, 429, 500 y 503), con cuándo ocurre cada uno, está en **[docs/codigos-de-error.md](docs/codigos-de-error.md)**.

## Pruebas

### Automáticas (Jest + Supertest)

```bash
docker compose up -d db
npm test
```

Las pruebas usan **su propia base** (`reservas_test`), que se crea y migra sola y se vacía antes de cada prueba; la base de desarrollo no se toca. Si la URL no termina en `_test`, las pruebas no corren.

| Archivo | Qué prueba |
|---|---|
| `tests/unit/reservation.service.test.ts` | Reglas del service de reservas con los repositorios simulados (sin base de datos): cruce, espacio inexistente, cancelar ajena, cancelar dos veces, ADMIN |
| `tests/integration/auth.test.ts` | Registro (201 sin contraseña, hash, rol ignorado, 409, 400 con detalle), login (token que sirve, 401), JSON roto, ruta inexistente |
| `tests/integration/spaces.test.ts` | 401, 403 por rol, 403 por no ser dueño, 404, 400, 409 por nombre repetido, DELETE solo ADMIN, búsqueda y paginación |
| `tests/integration/reservations.test.ts` | 201, 409 por cruce, horarios contiguos, **dos peticiones simultáneas: solo una gana**, 400, 404, 403 cruzado al cancelar, 409 al cancelar dos veces, horarios ocupados |
| `tests/integration/rate-limit.test.ts` | Login: 10 intentos fallidos → 401, el 11 → 429 |

### Integración continua

`.github/workflows/ci.yml` corre en cada push a `main` y en cada pull request: levanta PostgreSQL, instala, compila y ejecuta `npm test`. El resultado se ve en la pestaña **Actions** del repositorio y en cada pull request.

### Manuales

- **Swagger:** `/api-docs`, con el botón Authorize.
- **Postman:** colección en `docs/postman/ReservasAPI.postman_collection.json` (variable `baseUrl`). Trae los logins de los cuatro usuarios, las pruebas de permisos y los errores.
- **Frontend:** iniciar sesión con `cliente@reservas.com`, buscar un espacio, reservar, intentar el mismo horario otra vez (sale el mensaje de horario ocupado) y cancelar.

## Seguridad

| Medida | Dónde | Qué hace |
|---|---|---|
| Contraseñas con bcrypt | `auth.service.ts` | Nunca se guardan ni se devuelven en texto plano |
| `helmet()` | `src/app.ts` | Cabeceras HTTP que protegen contra ataques comunes del navegador |
| CORS | `src/app.ts`, `src/lib/origins.ts` | Solo las páginas de `CORS_ORIGIN` pueden usar la API; expone `X-Total-Count` |
| Límite de intentos | `rate-limit.middleware.ts` | 10 logins fallidos por IP cada 15 minutos; el 11 responde 429 |
| Tamaño del body | `express.json({ limit: '100kb' })` | Cuerpos más grandes responden 413 |
| Variables obligatorias | `src/index.ts` | Sin `DATABASE_URL` o `JWT_SECRET` la API no arranca |
| Datos que no vienen del cliente | Schemas Zod | El rol al registrarse, el `ownerId` del espacio y el `userId` de la reserva salen del token, nunca del body |

## Despliegue

**Docker.** `Dockerfile` de dos etapas: la primera instala todo y compila; la segunda solo trae las dependencias de producción y `dist/`, corre como el usuario `node` y al arrancar aplica las migraciones (`prisma migrate deploy`) antes de encender la API. `.dockerignore` deja fuera `node_modules`, `.env`, pruebas y evidencias.

**Render** (Web Service conectado al repositorio, más una base PostgreSQL de Render):

| Campo | Valor |
|---|---|
| Build Command | `npm ci --include=dev && npx prisma generate && npm run build` |
| Start Command | `npx prisma migrate deploy && npm start` |
| Variables | `DATABASE_URL` (Internal URL de la base de Render), `JWT_SECRET`, `NODE_ENV=production`, `CORS_ORIGIN` (URL del frontend) |

Después del primer despliegue, correr el seed una vez desde el equipo con `DATABASE_URL` apuntando a la External URL de la base de Render: `npm run seed`.

## Estructura del proyecto

```
reservas-api/
├── .github/workflows/ci.yml   Pruebas automáticas en GitHub Actions
├── prisma/
│   ├── schema.prisma          Modelos User, Space y Reservation
│   ├── migrations/            Historial de migraciones
│   └── seed.ts                Datos de prueba (npm run seed)
├── src/
│   ├── routes/                Endpoints y sus comentarios @swagger
│   ├── controllers/           Reciben la petición y arman la respuesta HTTP
│   ├── services/              Reglas del negocio
│   ├── repositories/          Consultas a la base con Prisma
│   ├── schemas/               Esquemas Zod de entrada
│   ├── middlewares/           Token, rol, validación, límite de intentos y errores
│   ├── errors/                AppError: error esperado con código HTTP y code
│   ├── docs/                  swagger.ts: configuración de la documentación
│   ├── lib/                   Cliente de Prisma y orígenes permitidos (CORS)
│   ├── types/                 Usuario autenticado en la request
│   ├── app.ts                 Arma la API sin encenderla (la usan las pruebas)
│   └── index.ts               Revisa las variables y enciende el servidor
├── tests/                     Pruebas unitarias y de integración
├── frontend/                  Página para iniciar sesión, buscar, reservar y cancelar
├── docs/
│   ├── codigos-de-error.md    Todos los códigos de error
│   ├── postman/               Colección de Postman
│   └── swagger/               Capturas de /api-docs
├── evidencias/                Capturas del taller de errores
├── Dockerfile, .dockerignore  Imagen de la API
├── docker-compose.yml         PostgreSQL (db) y la API (api)
└── .env.example               Plantilla de variables
```

Capas: **routes → controllers → services → repositories**. Los controladores no tienen `try/catch`: Express 5 manda al `errorMiddleware` cualquier error de una función `async`.

## Quién hizo qué

| Integrante | Aportes |
|---|---|
| Jhovanny Rodríguez | Configuración inicial, estructura del servidor y primera versión de espacios |
| Jarol Palechor | Nombre único de espacio, autenticación JWT, roles y autorización por propietario, catálogo y evidencias de errores, documentación inicial con Swagger, reservas con la regla de horarios sin cruces y la capa de repositorios |
| Aderson Rentería | Manejo de errores centralizado y validación con Zod, documentación completa con Swagger (hito 2), seguridad (helmet, CORS, límite de intentos, `app.ts`), búsqueda y paginación, seed, pruebas con Jest y Supertest, Docker, GitHub Actions, frontend y documentación final |

El detalle está en el historial de commits y en los pull requests del repositorio.
