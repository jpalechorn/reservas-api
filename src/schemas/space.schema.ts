import { z } from 'zod';

// z.coerce.number convierte "30" en 30. Con z.number() a secas, "30" seria rechazado.
// El ownerId NO esta en el esquema: siempre sale del usuario autenticado, nunca del body.
export const createSpaceSchema = z.object({
  name: z.string({ error: 'name es obligatorio' }).trim().min(2, 'name debe tener al menos 2 caracteres'),
  capacity: z.coerce
    .number({ error: 'capacity debe ser un numero' })
    .int('capacity debe ser un entero')
    .positive('capacity debe ser mayor que 0'),
  location: z.string({ error: 'location es obligatorio' }).trim().min(1, 'location es obligatorio'),
  type: z.string({ error: 'type es obligatorio' }).trim().min(1, 'type es obligatorio')
});

// Para editar, todos los campos son opcionales, pero debe venir al menos uno.
export const updateSpaceSchema = createSpaceSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, 'Envie al menos un campo para actualizar');

export type CreateSpaceBody = z.infer<typeof createSpaceSchema>;
export type UpdateSpaceBody = z.infer<typeof updateSpaceSchema>;

// Busqueda y paginacion de GET /api/spaces?search=&type=&page=&limit=
export const listSpacesSchema = z.object({
  search: z.string().trim().max(100, 'search es muy largo').optional(),
  type: z.string().trim().max(50, 'type es muy largo').optional(),
  page: z.coerce
    .number({ error: 'page debe ser un numero' })
    .int('page debe ser un entero')
    .min(1, 'page empieza en 1')
    .max(10000, 'page es muy grande')
    .default(1),
  limit: z.coerce
    .number({ error: 'limit debe ser un numero' })
    .int('limit debe ser un entero')
    .min(1, 'limit minimo es 1')
    .max(50, 'limit maximo es 50')
    .default(20)
});

export type ListSpacesQuery = z.infer<typeof listSpacesSchema>;
