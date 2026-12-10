import request from 'supertest';
import { app } from '../../src/app';
import { prisma } from '../../src/lib/prisma';
import { cleanDatabase, newClient, PASSWORD } from '../helpers';

beforeEach(cleanDatabase);
afterAll(() => prisma.$disconnect());

const ana = { name: 'Ana Torres', email: 'ana@test.com', password: PASSWORD };

describe('POST /api/auth/register', () => {
  it('crea un CLIENT y no devuelve la contrasena', async () => {
    const res = await request(app).post('/api/auth/register').send(ana);

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: ana.email, role: 'CLIENT' });
    expect(res.body.user).not.toHaveProperty('password');
  });

  it('guarda la contrasena como hash', async () => {
    await request(app).post('/api/auth/register').send(ana);

    const saved = await prisma.user.findUniqueOrThrow({ where: { email: ana.email } });
    expect(saved.password).not.toBe(ana.password);
    expect(saved.password).toMatch(/^\$2/);
  });

  it('ignora el rol que venga en el body', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...ana, role: 'ADMIN' });

    expect(res.body.user.role).toBe('CLIENT');
  });

  it('responde 409 EMAIL_TAKEN si el email ya existe', async () => {
    await request(app).post('/api/auth/register').send(ana);

    const res = await request(app).post('/api/auth/register').send(ana);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('responde 400 con el detalle de cada campo', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'A', email: 'no-es-email' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.map((d: { campo: string }) => d.campo)).toEqual(['name', 'email', 'password']);
  });
});

describe('POST /api/auth/login', () => {
  it('con credenciales correctas entrega un token que sirve en una ruta protegida', async () => {
    const token = await newClient('luis@test.com');

    const res = await request(app).get('/api/reservations/mias').set('Authorization', `Bearer ${token}`);

    expect(typeof token).toBe('string');
    expect(res.status).toBe(200);
  });

  it('con la contrasena mal responde 401 INVALID_CREDENTIALS y no trae el hash', async () => {
    await newClient('luis@test.com');

    const res = await request(app).post('/api/auth/login').send({ email: 'luis@test.com', password: 'otraclave' });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(JSON.stringify(res.body)).not.toMatch(/\$2[aby]\$/);
  });

  it('sin token responde 401 TOKEN_MISSING', async () => {
    const res = await request(app).get('/api/reservations/mias');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('TOKEN_MISSING');
  });
});

describe('Formato unico de errores', () => {
  it('JSON roto responde 400 INVALID_JSON', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('una ruta que no existe responde 404 ROUTE_NOT_FOUND', async () => {
    const res = await request(app).get('/api/no-existe');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });
});
