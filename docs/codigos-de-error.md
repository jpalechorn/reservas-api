# Códigos de error de ReservasAPI

Todos los errores responden con el mismo formato:

```json
{ "error": { "code": "RESERVATION_OVERLAP", "message": "El espacio ya esta reservado en ese horario", "details": { } } }
```

- `code` es estable: el frontend decide qué mostrar según este valor, no según el texto de `message`.
- `details` solo aparece en dos casos:
  - `VALIDATION_ERROR`: una lista con cada campo que falló, `[{ "campo": "capacity", "mensaje": "capacity debe ser mayor que 0" }]`.
  - `RESERVATION_OVERLAP`: la reserva con la que choca, `{ "reservaExistente": { "startsAt": "...", "endsAt": "..." } }`.
- En producción (`NODE_ENV=production`) un 500 nunca incluye `stack`.

## Tabla completa

| HTTP | code | Cuándo ocurre | Quién lo lanza |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | El body, el id de la ruta o la query no cumplen el esquema Zod. Ejemplos: correo inválido, contraseña de menos de 8 caracteres, `capacity` no positiva, `/api/spaces/abc`, `limit=500`, una reserva que termina antes de empezar, que empieza en el pasado o que dura más de 8 horas | `validate` (`src/middlewares/validate.middleware.ts`) |
| 400 | `INVALID_JSON` | El cuerpo no es un JSON válido | `errorMiddleware` |
| 401 | `TOKEN_MISSING` | La ruta exige token y no llegó `Authorization: Bearer <token>` | `requireAuth`, `requireRole` |
| 401 | `TOKEN_INVALID` | El token está alterado, mal formado o vencido | `requireAuth` |
| 401 | `INVALID_CREDENTIALS` | Login con un correo que no existe o una contraseña incorrecta (el mismo error en los dos casos) | `auth.service` |
| 403 | `FORBIDDEN_ROLE` | El rol no tiene permiso: un `CLIENT` crea un espacio, un `OWNER` elimina uno | `requireRole` |
| 403 | `NOT_SPACE_OWNER` | Un `OWNER` intenta editar o eliminar un espacio que no es suyo | `space.service` |
| 403 | `NOT_RESERVATION_OWNER` | Alguien intenta cancelar una reserva de otra persona (el `ADMIN` sí puede) | `reservation.service` |
| 404 | `SPACE_NOT_FOUND` | El espacio no existe (al consultarlo, editarlo, reservarlo o ver sus horarios) | `space.service`, `reservation.service` |
| 404 | `RESERVATION_NOT_FOUND` | La reserva a cancelar no existe | `reservation.service` |
| 404 | `NOT_FOUND` | Prisma no encontró el registro a modificar (P2025) | `errorMiddleware` |
| 404 | `ROUTE_NOT_FOUND` | La ruta o el verbo no existen, por ejemplo `GET /api/cursos` | `notFoundMiddleware` |
| 409 | `EMAIL_TAKEN` | Registro con un correo que ya tiene cuenta | `auth.service` |
| 409 | `RESERVATION_OVERLAP` | El horario se cruza con otra reserva confirmada del mismo espacio | `reservation.service` |
| 409 | `RESERVATION_ALREADY_CANCELLED` | La reserva ya estaba cancelada | `reservation.service` |
| 409 | `DUPLICATE` | Valor único repetido (P2002), por ejemplo un espacio con un nombre que ya existe | `errorMiddleware` |
| 409 | `RELATION_CONFLICT` | La operación viola una relación (P2003), por ejemplo eliminar un espacio que tiene reservas | `errorMiddleware` |
| 413 | `PAYLOAD_TOO_LARGE` | El cuerpo supera 100 KB | `errorMiddleware` |
| 429 | `TOO_MANY_REQUESTS` | Más de 10 intentos fallidos de login desde la misma IP en 15 minutos | `loginLimiter` (`src/middlewares/rate-limit.middleware.ts`) |
| 500 | `INTERNAL_ERROR` | Error inesperado del servidor | `errorMiddleware` |
| 503 | `DATABASE_UNAVAILABLE` | PostgreSQL no responde (P1001, P1002, P1017 o error al iniciar Prisma) | `errorMiddleware` |

## Regla de las reservas

Dos reservas confirmadas del mismo espacio se cruzan si una empieza antes de que la otra termine, y viceversa (`startsAt < finOtra` y `endsAt > inicioOtra`). Una que termina a las 10:00 y otra que empieza a las 10:00 **no** se cruzan.

La revisión y la creación ocurren dentro de una transacción que bloquea la fila del espacio (`SELECT ... FOR UPDATE`). Si dos personas piden el mismo horario al mismo tiempo, la segunda espera a que termine la primera, ve la reserva nueva y recibe `409 RESERVATION_OVERLAP`. La prueba `dos peticiones al mismo tiempo por el mismo horario: solo una gana` (`tests/integration/reservations.test.ts`) lo comprueba.

## Cómo los muestra el frontend

`frontend/app.js` tiene un objeto `MENSAJES` que traduce cada `code` a un texto para el usuario (por ejemplo, `RESERVATION_OVERLAP` → "Ese horario ya está reservado. Elija otro."). Si llega un `code` que no está en la lista, muestra el `message` de la API. Con `TOKEN_INVALID` cierra la sesión.
