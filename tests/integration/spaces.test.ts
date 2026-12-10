import request from 'supertest';
import { Role } from '@prisma/client';
import { app } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { bearer, cleanDatabase, newClient, newSpace, newUserWithRole } from '../helpers';

beforeEach(cleanDatabase);
afterAll(() => prisma.$disconnect());

const sala = { name: 'Sala Norte', capacity: 12, location: 'Bloque B', type: 'sala' };

describe('POST /api/spaces', () => {
  it('sin token responde 401', async () => {
    const res = await request(app).post('/api/spaces').send(sala);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_MISSING');
  });

  it('un CLIENT no puede crear espacios: 403 FORBIDDEN_ROLE', async () => {
    const token = await newClient('cliente@test.com');

    const res = await request(app).post('/api/spaces').set(bearer(token)).send(sala);

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN_ROLE');
  });

  it('un OWNER crea el espacio a su nombre (el ownerId del body se ignora)', async () => {
    const owner = await newUserWithRole('owner@test.com', Role.OWNER);

    const res = await request(app)
      .post('/api/spaces')
      .set(bearer(owner.token))
      .send({ ...sala, ownerId: 9999 });

    expect(res.status).toBe(201);
    expect(res.body.ownerId).toBe(owner.id);
  });

  it('responde 400 con el detalle si los datos son invalidos', async () => {
    const owner = await newUserWithRole('owner@test.com', Role.OWNER);

    const res = await request(app)
      .post('/api/spaces')
      .set(bearer(owner.token))
      .send({ ...sala, capacity: -3 });

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].campo).toBe('capacity');
  });

  it('un nombre repetido responde 409 DUPLICATE', async () => {
    const owner = await newUserWithRole('owner@test.com', Role.OWNER);
    await request(app).post('/api/spaces').set(bearer(owner.token)).send(sala);

    const res = await request(app).post('/api/spaces').set(bearer(owner.token)).send(sala);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('DUPLICATE');
  });
});

describe('PUT y DELETE /api/spaces/:id', () => {
  it('un OWNER no puede editar el espacio de otro: 403 NOT_SPACE_OWNER', async () => {
    const dueno = await newUserWithRole('dueno@test.com', Role.OWNER);
    const otro = await newUserWithRole('otro@test.com', Role.OWNER);
    const space = await newSpace(dueno.id);

    const res = await request(app).put(`/api/spaces/${space.id}`).set(bearer(otro.token)).send({ capacity: 5 });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('NOT_SPACE_OWNER');
  });

  it('un espacio que no existe responde 404 SPACE_NOT_FOUND', async () => {
    const owner = await newUserWithRole('owner@test.com', Role.OWNER);

    const res = await request(app).put('/api/spaces/999999').set(bearer(owner.token)).send({ capacity: 5 });

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('SPACE_NOT_FOUND');
  });

  it('solo el ADMIN puede eliminar', async () => {
    const owner = await newUserWithRole('owner@test.com', Role.OWNER);
    const admin = await newUserWithRole('admin@test.com', Role.ADMIN);
    const space = await newSpace(owner.id);

    const comoOwner = await request(app).delete(`/api/spaces/${space.id}`).set(bearer(owner.token));
    const comoAdmin = await request(app).delete(`/api/spaces/${space.id}`).set(bearer(admin.token));

    expect(comoOwner.status).toBe(403);
    expect(comoAdmin.status).toBe(204);
  });

  it('un id que no es numero responde 400', async () => {
    const res = await request(app).get('/api/spaces/abc');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/spaces (busqueda y paginacion)', () => {
  beforeEach(async () => {
    const owner = await newUserWithRole('owner@test.com', Role.OWNER);
    await newSpace(owner.id, 'Sala Norte');
    await newSpace(owner.id, 'Sala Sur');
    await newSpace(owner.id, 'Laboratorio');
  });

  it('devuelve una pagina y el total en X-Total-Count', async () => {
    const res = await request(app).get('/api/spaces?page=1&limit=2');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.headers['x-total-count']).toBe('3');
  });

  it('la segunda pagina trae lo que falta', async () => {
    const res = await request(app).get('/api/spaces?page=2&limit=2');

    expect(res.body).toHaveLength(1);
  });

  it('busca por nombre sin importar mayusculas', async () => {
    const res = await request(app).get('/api/spaces?search=SALA');

    expect(res.body.map((s: { name: string }) => s.name)).toEqual(['Sala Norte', 'Sala Sur']);
    expect(res.headers['x-total-count']).toBe('2');
  });

  it('un limit fuera de rango responde 400', async () => {
    const res = await request(app).get('/api/spaces?limit=500');

    expect(res.status).toBe(400);
    expect(res.body.error.details[0].campo).toBe('limit');
  });
});
