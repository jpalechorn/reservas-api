import request from 'supertest';
import { Role } from '@prisma/client';
import { app } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { at, bearer, cleanDatabase, newClient, newSpace, newUserWithRole } from '../helpers';

let spaceId: number;
let ana: string;
let luis: string;

beforeEach(async () => {
  await cleanDatabase();
  const owner = await newUserWithRole('owner@test.com', Role.OWNER);
  spaceId = (await newSpace(owner.id)).id;
  ana = await newClient('ana@test.com');
  luis = await newClient('luis@test.com');
});
afterAll(() => prisma.$disconnect());

const reservar = (token: string, startsAt: string, endsAt: string) =>
  request(app).post('/api/reservations').set(bearer(token)).send({ spaceId, startsAt, endsAt });

describe('POST /api/reservations', () => {
  it('reserva un horario libre: 201 y queda CONFIRMED', async () => {
    const res = await reservar(ana, at(8), at(10));

    expect(res.status).toBe(201);
    expect(res.body.status).toBe('CONFIRMED');
  });

  it('un horario que se cruza responde 409 RESERVATION_OVERLAP con la reserva que choca', async () => {
    await reservar(ana, at(8), at(10));

    const res = await reservar(luis, at(9), at(11));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('RESERVATION_OVERLAP');
    expect(res.body.error.details.reservaExistente).toHaveProperty('startsAt');
  });

  it('una reserva que empieza justo cuando termina la otra SI se permite', async () => {
    await reservar(ana, at(8), at(10));

    const res = await reservar(luis, at(10), at(12));

    expect(res.status).toBe(201);
  });

  it('dos peticiones al mismo tiempo por el mismo horario: solo una gana', async () => {
    const [a, b] = await Promise.all([reservar(ana, at(14), at(16)), reservar(luis, at(14), at(16))]);

    expect([a.status, b.status].sort()).toEqual([201, 409]);
    expect(await prisma.reservation.count({ where: { spaceId, status: 'CONFIRMED' } })).toBe(1);
  });

  it('fechas al reves responden 400', async () => {
    const res = await reservar(ana, at(10), at(8));

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].campo).toBe('endsAt');
  });

  it('un espacio que no existe responde 404 SPACE_NOT_FOUND', async () => {
    const res = await request(app)
      .post('/api/reservations')
      .set(bearer(ana))
      .send({ spaceId: 999999, startsAt: at(8), endsAt: at(10) });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('SPACE_NOT_FOUND');
  });
});

describe('PATCH /api/reservations/:id/cancelar', () => {
  it('otro usuario no puede cancelar mi reserva: 403 NOT_RESERVATION_OWNER', async () => {
    const reserva = await reservar(ana, at(8), at(10));

    const res = await request(app).patch(`/api/reservations/${reserva.body.id}/cancelar`).set(bearer(luis));

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_RESERVATION_OWNER');
  });

  it('al cancelar, el horario queda libre otra vez', async () => {
    const reserva = await reservar(ana, at(8), at(10));

    const cancel = await request(app).patch(`/api/reservations/${reserva.body.id}/cancelar`).set(bearer(ana));
    const otra = await reservar(luis, at(8), at(10));

    expect(cancel.status).toBe(200);
    expect(otra.status).toBe(201);
  });

  it('cancelar dos veces responde 409 RESERVATION_ALREADY_CANCELLED', async () => {
    const reserva = await reservar(ana, at(8), at(10));
    await request(app).patch(`/api/reservations/${reserva.body.id}/cancelar`).set(bearer(ana));

    const res = await request(app).patch(`/api/reservations/${reserva.body.id}/cancelar`).set(bearer(ana));

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('RESERVATION_ALREADY_CANCELLED');
  });
});

describe('GET /api/reservations/mias y /api/spaces/:id/reservas', () => {
  it('cada usuario ve solo sus reservas', async () => {
    await reservar(ana, at(8), at(10));
    await reservar(luis, at(12), at(13));

    const res = await request(app).get('/api/reservations/mias').set(bearer(ana));

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it('los horarios ocupados de un espacio son publicos y no dicen quien reservo', async () => {
    await reservar(ana, at(8), at(10));

    const res = await request(app).get(`/api/spaces/${spaceId}/reservas`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).not.toHaveProperty('userId');
  });
});
