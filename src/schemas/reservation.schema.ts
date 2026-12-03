import { z } from 'zod';

// Las fechas llegan en ISO 8601, por ejemplo "2026-12-10T08:00:00-05:00".
// El userId no esta en el esquema: siempre sale del token.
export const createReservationSchema = z
  .object({
    spaceId: z.coerce
      .number({ error: 'spaceId debe ser un numero' })
      .int('spaceId debe ser un entero')
      .positive('spaceId debe ser mayor que 0'),
    startsAt: z.coerce.date({ error: 'startsAt debe ser una fecha valida' }),
    endsAt: z.coerce.date({ error: 'endsAt debe ser una fecha valida' })
  })
  .refine((d) => d.endsAt > d.startsAt, {
    message: 'endsAt debe ser posterior a startsAt',
    path: ['endsAt']
  })
  .refine((d) => d.startsAt > new Date(), {
    message: 'No se puede reservar en una fecha que ya paso',
    path: ['startsAt']
  })
  .refine((d) => d.endsAt.getTime() - d.startsAt.getTime() <= 8 * 60 * 60 * 1000, {
    message: 'Una reserva no puede durar mas de 8 horas',
    path: ['endsAt']
  });

export type CreateReservationBody = z.infer<typeof createReservationSchema>;
