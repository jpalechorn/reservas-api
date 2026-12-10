import path from 'path';
import swaggerJsdoc from 'swagger-jsdoc';

// Especificación OpenAPI de ReservasAPI (Hito 2).
// Aquí van los datos generales, la seguridad y todo lo que se reutiliza (schemas, parameters
// y responses); cada endpoint se documenta con un comentario @swagger encima de su ruta en src/routes.

// Respuesta de error con un ejemplo real de la API (mismo code y message que devuelve el servidor).
function errorResponse(description: string, code: string, message: string) {
  return {
    description,
    content: {
      'application/json': {
        schema: { $ref: '#/components/schemas/Error' },
        example: { error: { code, message } }
      }
    }
  };
}

export const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'ReservasAPI',
      version: '1.0.0',
      description:
        'API para gestionar espacios reservables (aulas, salas, laboratorios) con autenticacion JWT y roles ADMIN, OWNER y CLIENT. ' +
        'Todos los errores responden con el formato { "error": { "code", "message", "details" } }.'
    },
    servers: [{ url: '/', description: 'Este servidor' }],
    tags: [
      { name: 'Auth', description: 'Registro e inicio de sesion. El login entrega el token para el boton Authorize' },
      { name: 'Espacios', description: 'Espacios reservables. Consultar es publico; crear y editar exige OWNER o ADMIN y eliminar solo ADMIN' },
      { name: 'Reservas', description: 'Reservar espacios en un horario. Un espacio no puede tener dos reservas confirmadas que se crucen' },
      { name: 'Sistema', description: 'Estado del servidor' }
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
      },
      schemas: {
        Space: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 1 },
            name: { type: 'string', example: 'Sala de Juntas Norte' },
            capacity: { type: 'integer', example: 12 },
            location: { type: 'string', example: 'Bloque B, piso 2' },
            type: { type: 'string', example: 'sala de reuniones' },
            ownerId: { type: 'integer', description: 'Id del OWNER o ADMIN que creo el espacio', example: 2 }
          }
        },
        SpaceInput: {
          type: 'object',
          required: ['name', 'capacity', 'location', 'type'],
          description: 'El ownerId no se envia: se toma del usuario del token',
          properties: {
            name: { type: 'string', minLength: 2, description: 'Unico entre todos los espacios', example: 'Laboratorio de Redes 3' },
            capacity: { type: 'integer', minimum: 1, example: 30 },
            location: { type: 'string', minLength: 1, example: 'Bloque C, piso 1' },
            type: { type: 'string', minLength: 1, example: 'laboratorio' }
          }
        },
        SpaceUpdate: {
          type: 'object',
          minProperties: 1,
          description: 'Todos los campos son opcionales, pero debe venir al menos uno',
          properties: {
            name: { type: 'string', minLength: 2, example: 'Sala de Juntas Norte' },
            capacity: { type: 'integer', minimum: 1, example: 15 },
            location: { type: 'string', minLength: 1, example: 'Bloque B, piso 2' },
            type: { type: 'string', minLength: 1, example: 'sala de reuniones' }
          }
        },
        // Datos publicos de un usuario: la API nunca devuelve la contraseña.
        Usuario: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 4 },
            name: { type: 'string', example: 'Laura Gomez' },
            email: { type: 'string', format: 'email', example: 'laura.gomez@reservas.com' },
            role: { type: 'string', enum: ['ADMIN', 'OWNER', 'CLIENT'], example: 'CLIENT' }
          }
        },
        RegisterInput: {
          type: 'object',
          required: ['name', 'email', 'password'],
          description: 'El rol no se envia: el registro publico siempre crea un CLIENT',
          properties: {
            name: { type: 'string', minLength: 2, example: 'Laura Gomez' },
            email: { type: 'string', format: 'email', example: 'laura.gomez@reservas.com' },
            password: { type: 'string', format: 'password', minLength: 8, example: 'Reserva2026*' }
          }
        },
        LoginInput: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email', example: 'owner1@reservas.com' },
            password: { type: 'string', format: 'password', minLength: 1, example: 'OwnerPrueba123*' }
          }
        },
        RegisterResponse: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'Usuario registrado correctamente' },
            user: { $ref: '#/components/schemas/Usuario' }
          }
        },
        LoginResponse: {
          type: 'object',
          properties: {
            token: {
              type: 'string',
              description: 'JWT para pegar en Authorize (sin la palabra Bearer). Vence segun JWT_EXPIRES_IN (8h por defecto)',
              example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Miwicm9sZSI6Ik9XTkVSIn0.firma'
            },
            user: { $ref: '#/components/schemas/Usuario' }
          }
        },
        Reservation: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 7 },
            startsAt: { type: 'string', format: 'date-time', example: '2026-12-10T13:00:00.000Z' },
            endsAt: { type: 'string', format: 'date-time', example: '2026-12-10T15:00:00.000Z' },
            status: { type: 'string', enum: ['CONFIRMED', 'CANCELLED'], example: 'CONFIRMED' },
            createdAt: { type: 'string', format: 'date-time', example: '2026-12-03T14:20:00.000Z' },
            userId: { type: 'integer', example: 4 },
            spaceId: { type: 'integer', example: 1 },
            space: {
              type: 'object',
              properties: {
                id: { type: 'integer', example: 1 },
                name: { type: 'string', example: 'Sala de Juntas Norte' }
              }
            }
          }
        },
        ReservationInput: {
          type: 'object',
          required: ['spaceId', 'startsAt', 'endsAt'],
          description: 'El userId no se envia: se toma del token. endsAt debe ser posterior a startsAt, startsAt en el futuro y maximo 8 horas',
          properties: {
            spaceId: { type: 'integer', minimum: 1, example: 1 },
            startsAt: { type: 'string', format: 'date-time', example: '2026-12-10T08:00:00-05:00' },
            endsAt: { type: 'string', format: 'date-time', example: '2026-12-10T10:00:00-05:00' }
          }
        },
        BusySlot: {
          type: 'object',
          properties: {
            id: { type: 'integer', example: 7 },
            startsAt: { type: 'string', format: 'date-time', example: '2026-12-10T13:00:00.000Z' },
            endsAt: { type: 'string', format: 'date-time', example: '2026-12-10T15:00:00.000Z' }
          }
        },
        Health: {
          type: 'object',
          properties: {
            status: { type: 'string', example: 'ok' }
          }
        },
        Error: {
          type: 'object',
          required: ['error'],
          properties: {
            error: {
              type: 'object',
              required: ['code', 'message'],
              properties: {
                code: { type: 'string', description: 'Codigo estable del error (ver tabla en el README)', example: 'VALIDATION_ERROR' },
                message: { type: 'string', example: 'Datos de entrada invalidos' },
                details: {
                  description:
                    'En VALIDATION_ERROR: una lista con cada campo que fallo. En RESERVATION_OVERLAP: la reserva con la que choca',
                  oneOf: [
                    {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          campo: { type: 'string', example: 'capacity' },
                          mensaje: { type: 'string', example: 'capacity debe ser mayor que 0' }
                        }
                      }
                    },
                    {
                      type: 'object',
                      properties: {
                        reservaExistente: {
                          type: 'object',
                          properties: {
                            startsAt: { type: 'string', format: 'date-time' },
                            endsAt: { type: 'string', format: 'date-time' }
                          }
                        }
                      }
                    }
                  ]
                }
              }
            }
          }
        }
      },
      // Parametros que se repiten en varias rutas
      parameters: {
        ReservationIdParam: {
          name: 'id',
          in: 'path',
          required: true,
          description: 'Id de la reserva (entero mayor que 0)',
          schema: { type: 'integer', minimum: 1, example: 7 }
        },
        IdParam: {
          name: 'id',
          in: 'path',
          required: true,
          description: 'Id del espacio (entero mayor que 0)',
          schema: { type: 'integer', minimum: 1, example: 1 }
        }
      },
      // Respuestas de error que se repiten en varias rutas
      responses: {
        BadRequest: {
          description: 'Datos de entrada invalidos (VALIDATION_ERROR) o JSON mal escrito (INVALID_JSON)',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' },
              example: {
                error: {
                  code: 'VALIDATION_ERROR',
                  message: 'Datos de entrada invalidos',
                  details: [{ campo: 'capacity', mensaje: 'capacity debe ser mayor que 0' }]
                }
              }
            }
          }
        },
        Unauthorized: errorResponse(
          'Falta el token (TOKEN_MISSING) o no es valido o vencio (TOKEN_INVALID)',
          'TOKEN_MISSING',
          'Token de autenticacion requerido'
        ),
        InvalidCredentials: errorResponse(
          'Correo o contraseña incorrectos (INVALID_CREDENTIALS)',
          'INVALID_CREDENTIALS',
          'Credenciales incorrectas'
        ),
        Forbidden: errorResponse(
          'El rol no tiene permiso (FORBIDDEN_ROLE) o el espacio no es suyo (NOT_SPACE_OWNER)',
          'FORBIDDEN_ROLE',
          'No tienes permisos para realizar esta operacion'
        ),
        NotFound: errorResponse('El espacio no existe (SPACE_NOT_FOUND)', 'SPACE_NOT_FOUND', 'Espacio no encontrado'),
        EmailTaken: errorResponse(
          'El correo ya esta registrado (EMAIL_TAKEN)',
          'EMAIL_TAKEN',
          'El correo electronico ya esta registrado'
        ),
        Conflict: errorResponse(
          'Ya existe un espacio con ese nombre (DUPLICATE)',
          'DUPLICATE',
          'Ya existe un registro con ese valor unico'
        ),
        ReservationOverlap: {
          description: 'El horario se cruza con otra reserva confirmada del mismo espacio (RESERVATION_OVERLAP)',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/Error' },
              example: {
                error: {
                  code: 'RESERVATION_OVERLAP',
                  message: 'El espacio ya esta reservado en ese horario',
                  details: { reservaExistente: { startsAt: '2026-12-10T13:00:00.000Z', endsAt: '2026-12-10T15:00:00.000Z' } }
                }
              }
            }
          }
        },
        ReservationNotFound: errorResponse('La reserva no existe (RESERVATION_NOT_FOUND)', 'RESERVATION_NOT_FOUND', 'Reserva no encontrada'),
        NotReservationOwner: errorResponse(
          'La reserva es de otra persona (NOT_RESERVATION_OWNER)',
          'NOT_RESERVATION_OWNER',
          'No puedes cancelar una reserva de otra persona'
        ),
        ReservationAlreadyCancelled: errorResponse(
          'La reserva ya estaba cancelada (RESERVATION_ALREADY_CANCELLED)',
          'RESERVATION_ALREADY_CANCELLED',
          'La reserva ya estaba cancelada'
        ),
        TooManyRequests: errorResponse(
          'Más de 10 intentos fallidos de login desde la misma IP en 15 minutos (TOO_MANY_REQUESTS)',
          'TOO_MANY_REQUESTS',
          'Demasiados intentos. Espere 15 minutos'
        ),
        InternalError: errorResponse(
          'Error inesperado del servidor (INTERNAL_ERROR), por ejemplo falta JWT_SECRET. En produccion no incluye stack',
          'INTERNAL_ERROR',
          'Error interno del servidor'
        ),
        ServiceUnavailable: errorResponse(
          'La base de datos no responde (DATABASE_UNAVAILABLE)',
          'DATABASE_UNAVAILABLE',
          'Servicio no disponible, intente mas tarde'
        )
      }
    }
  },
  // Rutas relativas a este archivo: funciona con npm run dev (src/routes/*.ts) y con
  // npm start (dist/routes/*.js), sin depender de la carpeta desde donde se arranque.
  // El replace cambia las barras de Windows (\\) por /, que es lo que entiende el patron.
  apis: [path.join(__dirname, '../routes/*.{ts,js}').replace(/\\/g, '/')]
});
