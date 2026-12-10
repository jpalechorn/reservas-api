import request from 'supertest';
import { app } from '../../src/app';
import { prisma } from '../../src/lib/prisma';

afterAll(() => prisma.$disconnect());

// Archivo aparte: el contador de intentos es por proceso y no debe afectar las demas pruebas.
describe('Limite de intentos en el login', () => {
  it('los 10 primeros intentos fallidos responden 401 y el 11 responde 429', async () => {
    const intento = () =>
      request(app).post('/api/auth/login').send({ email: 'nadie@test.com', password: 'mala12345' });

    for (let i = 0; i < 10; i++) {
      expect((await intento()).status).toBe(401);
    }
    const res = await intento();

    expect(res.status).toBe(429);
    expect(res.body.error.code).toBe('TOO_MANY_REQUESTS');
  });
});
