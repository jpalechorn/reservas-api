import type { Role } from '@prisma/client';
import * as reservationRepository from '../repositories/reservation.repository';
import * as spaceRepository from '../repositories/space.repository';
import { AppError } from '../errors/app-error';
import { CreateReservationBody } from '../schemas/reservation.schema';

// Regla del negocio: un espacio no puede tener dos reservas confirmadas
// en horarios que se cruzan. Todo pasa en una transaccion con el espacio bloqueado,
// para que dos personas no puedan quedarse con el mismo horario al mismo tiempo.
export async function createReservation(userId: number, data: CreateReservationBody) {
  return reservationRepository.inTransaction(async (db) => {
    const space = await reservationRepository.lockSpace(db, data.spaceId);
    if (!space) throw new AppError(404, 'Espacio no encontrado', 'SPACE_NOT_FOUND');

    const choque = await reservationRepository.findOverlap(db, data.spaceId, data.startsAt, data.endsAt);
    if (choque) {
      throw new AppError(409, 'El espacio ya esta reservado en ese horario', 'RESERVATION_OVERLAP', {
        reservaExistente: { startsAt: choque.startsAt, endsAt: choque.endsAt }
      });
    }

    return reservationRepository.create(db, { userId, ...data });
  });
}

// Solo quien hizo la reserva (o un ADMIN) puede cancelarla.
export async function cancelReservation(id: number, userId: number, userRole: Role) {
  const reserva = await reservationRepository.findById(id);
  if (!reserva) throw new AppError(404, 'Reserva no encontrada', 'RESERVATION_NOT_FOUND');

  if (userRole !== 'ADMIN' && reserva.userId !== userId) {
    throw new AppError(403, 'No puedes cancelar una reserva de otra persona', 'NOT_RESERVATION_OWNER');
  }
  if (reserva.status === 'CANCELLED') {
    throw new AppError(409, 'La reserva ya estaba cancelada', 'RESERVATION_ALREADY_CANCELLED');
  }

  return reservationRepository.cancel(id);
}

export async function listMyReservations(userId: number) {
  return reservationRepository.findByUser(userId);
}

// Horarios ocupados de un espacio: sirve para que el frontend muestre que esta libre.
// No incluye quien reservo.
export async function listBusySlots(spaceId: number) {
  const space = await spaceRepository.findById(spaceId);
  if (!space) throw new AppError(404, 'Espacio no encontrado', 'SPACE_NOT_FOUND');
  return reservationRepository.findConfirmedBySpace(spaceId);
}
