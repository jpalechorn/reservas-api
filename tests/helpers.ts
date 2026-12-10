import bcrypt from 'bcryptjs';
import request from 'supertest';
import { Role } from '@prisma/client';
import { app } from '../src/app';
import { prisma } from '../src/lib/prisma';

export const PASSWORD = 'Clave12345*';

// Deja la base de prueba vacia. El orden importa: primero lo que depende de otros.
export async function cleanDatabase() {
  await prisma.reservation.deleteMany();
  await prisma.space.deleteMany();
  await prisma.user.deleteMany();
}

export async function loginAs(email: string): Promise<string> {
  const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
  return res.body.token;
}

// Registra un CLIENT por la API (como lo haria el frontend) y devuelve su token.
export async function newClient(email: string): Promise<string> {
  await request(app).post('/api/auth/register').send({ name: 'Cliente', email, password: PASSWORD });
  return loginAs(email);
}

// OWNER y ADMIN no se pueden registrar por la API: se crean directo en la base.
export async function newUserWithRole(email: string, role: Role) {
  const user = await prisma.user.create({
    data: { name: role, email, password: await bcrypt.hash(PASSWORD, 4), role }
  });
  return { id: user.id, token: await loginAs(email) };
}

export function newSpace(ownerId: number, name = 'Sala de pruebas') {
  return prisma.space.create({
    data: { name, capacity: 10, location: 'Bloque A', type: 'sala', ownerId }
  });
}

// Una fecha futura fija a partir de manana, a la hora indicada (UTC).
export function at(hour: number, minute = 0, daysAhead = 1): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysAhead);
  d.setUTCHours(hour, minute, 0, 0);
  return d.toISOString();
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
