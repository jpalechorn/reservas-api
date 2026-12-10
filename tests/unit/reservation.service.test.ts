import * as reservationRepository from '../../src/repositories/reservation.repository';
import * as spaceRepository from '../../src/repositories/space.repository';
import {
  cancelReservation,
  createReservation,
  listBusySlots
} from '../../src/services/reservation.service';

// Prueba UNITARIA: se prueban solo las reglas del Service.
// Los repositorios son de mentira (mocks), por eso no hace falta PostgreSQL.
jest.mock('../../src/repositories/reservation.repository');
jest.mock('../../src/repositories/space.repository');

const reservations = jest.mocked(reservationRepository);
const spaces = jest.mocked(spaceRepository);

const startsAt = new Date('2030-01-10T13:00:00Z');
const endsAt = new Date('2030-01-10T15:00:00Z');
const body = { spaceId: 5, startsAt, endsAt };

// Una reserva guardada, con los campos que devuelve Prisma.
const saved = (over: Partial<{ id: number; userId: number; status: 'CONFIRMED' | 'CANCELLED' }> = {}) => ({
  id: 1,
  userId: 10,
  spaceId: 5,
  startsAt,
  endsAt,
  status: 'CONFIRMED' as const,
  createdAt: new Date(),
  ...over
});

beforeEach(() => {
  jest.resetAllMocks();
  reservations.inTransaction.mockImplementation((work) => work({} as reservationRepository.Db));
  reservations.lockSpace.mockResolvedValue({ id: 5 });
  reservations.findOverlap.mockResolvedValue(null);
});

describe('createReservation', () => {
  it('reserva cuando el horario esta libre, a nombre del usuario del token', async () => {
    const created = { ...saved(), space: { id: 5, name: 'Sala' } };
    reservations.create.mockResolvedValue(created);

    const result = await createReservation(10, body);

    expect(result).toEqual(created);
    expect(reservations.create).toHaveBeenCalledWith(expect.anything(), { userId: 10, ...body });
  });

  it('rechaza con RESERVATION_OVERLAP si el horario se cruza con otra reserva', async () => {
    reservations.findOverlap.mockResolvedValue(saved({ id: 7, userId: 99 }));

    await expect(createReservation(10, body)).rejects.toMatchObject({
      statusCode: 409,
      code: 'RESERVATION_OVERLAP'
    });
    expect(reservations.create).not.toHaveBeenCalled();
  });

  it('rechaza con SPACE_NOT_FOUND si el espacio no existe', async () => {
    reservations.lockSpace.mockResolvedValue(null);

    await expect(createReservation(10, { ...body, spaceId: 999 })).rejects.toMatchObject({
      statusCode: 404,
      code: 'SPACE_NOT_FOUND'
    });
    expect(reservations.findOverlap).not.toHaveBeenCalled();
  });

  it('busca cruces solo dentro de la transaccion, con el espacio bloqueado', async () => {
    reservations.create.mockResolvedValue({ ...saved(), space: { id: 5, name: 'Sala' } });

    await createReservation(10, body);

    expect(reservations.inTransaction).toHaveBeenCalledTimes(1);
    expect(reservations.lockSpace).toHaveBeenCalledWith(expect.anything(), 5);
    expect(reservations.findOverlap).toHaveBeenCalledWith(expect.anything(), 5, startsAt, endsAt);
  });
});

describe('cancelReservation', () => {
  it('el dueno de la reserva la cancela', async () => {
    reservations.findById.mockResolvedValue(saved());
    reservations.cancel.mockResolvedValue({ ...saved({ status: 'CANCELLED' }), space: { id: 5, name: 'Sala' } });

    const result = await cancelReservation(1, 10, 'CLIENT');

    expect(result.status).toBe('CANCELLED');
  });

  it('no deja cancelar la reserva de otra persona', async () => {
    reservations.findById.mockResolvedValue(saved({ userId: 77 }));

    await expect(cancelReservation(1, 10, 'CLIENT')).rejects.toMatchObject({
      statusCode: 403,
      code: 'NOT_RESERVATION_OWNER'
    });
    expect(reservations.cancel).not.toHaveBeenCalled();
  });

  it('el ADMIN puede cancelar la reserva de cualquiera', async () => {
    reservations.findById.mockResolvedValue(saved({ userId: 77 }));
    reservations.cancel.mockResolvedValue({ ...saved({ status: 'CANCELLED' }), space: { id: 5, name: 'Sala' } });

    await cancelReservation(1, 10, 'ADMIN');

    expect(reservations.cancel).toHaveBeenCalledWith(1);
  });

  it('rechaza con RESERVATION_ALREADY_CANCELLED si ya estaba cancelada', async () => {
    reservations.findById.mockResolvedValue(saved({ status: 'CANCELLED' }));

    await expect(cancelReservation(1, 10, 'CLIENT')).rejects.toMatchObject({
      statusCode: 409,
      code: 'RESERVATION_ALREADY_CANCELLED'
    });
  });

  it('rechaza con RESERVATION_NOT_FOUND si no existe', async () => {
    reservations.findById.mockResolvedValue(null);

    await expect(cancelReservation(99, 10, 'CLIENT')).rejects.toMatchObject({
      statusCode: 404,
      code: 'RESERVATION_NOT_FOUND'
    });
  });
});

describe('listBusySlots', () => {
  it('responde 404 si el espacio no existe', async () => {
    spaces.findById.mockResolvedValue(null);

    await expect(listBusySlots(999)).rejects.toMatchObject({ statusCode: 404, code: 'SPACE_NOT_FOUND' });
  });
});
