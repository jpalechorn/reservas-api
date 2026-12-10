import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';

// Cliente con el que se consulta dentro de una transaccion.
export type Db = Prisma.TransactionClient;

// Todo lo que pase adentro se guarda completo, o no se guarda nada.
export function inTransaction<T>(work: (db: Db) => Promise<T>): Promise<T> {
  return prisma.$transaction(work);
}

// FOR UPDATE aparta la fila del espacio mientras dura la transaccion: si dos personas
// piden el mismo horario al mismo tiempo, la segunda espera a que termine la primera
// y ya ve la reserva que se acaba de crear.
export async function lockSpace(db: Db, spaceId: number): Promise<{ id: number } | null> {
  const rows = await db.$queryRaw<{ id: number }[]>`
    SELECT id FROM "Space" WHERE id = ${spaceId} FOR UPDATE`;
  return rows[0] ?? null;
}

// Dos horarios se cruzan si uno empieza antes de que el otro termine, y viceversa.
// Una reserva que termina a las 10:00 y otra que empieza a las 10:00 NO se cruzan.
export function findOverlap(db: Db, spaceId: number, startsAt: Date, endsAt: Date) {
  return db.reservation.findFirst({
    where: {
      spaceId,
      status: 'CONFIRMED',
      startsAt: { lt: endsAt },
      endsAt: { gt: startsAt }
    }
  });
}

export function create(db: Db, data: { userId: number; spaceId: number; startsAt: Date; endsAt: Date }) {
  return db.reservation.create({ data, include: { space: { select: { id: true, name: true } } } });
}

export function findById(id: number) {
  return prisma.reservation.findUnique({ where: { id } });
}

// Borrado logico: la reserva queda en la historia como cancelada.
export function cancel(id: number) {
  return prisma.reservation.update({
    where: { id },
    data: { status: 'CANCELLED' },
    include: { space: { select: { id: true, name: true } } }
  });
}

// include trae el espacio en la misma consulta (sin N+1) y solo con los campos necesarios.
export function findByUser(userId: number) {
  return prisma.reservation.findMany({
    where: { userId },
    orderBy: { startsAt: 'desc' },
    include: { space: { select: { id: true, name: true } } }
  });
}

export function findConfirmedBySpace(spaceId: number) {
  return prisma.reservation.findMany({
    where: { spaceId, status: 'CONFIRMED', endsAt: { gt: new Date() } },
    orderBy: { startsAt: 'asc' },
    select: { id: true, startsAt: true, endsAt: true }
  });
}
