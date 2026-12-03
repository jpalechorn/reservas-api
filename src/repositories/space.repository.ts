import type { Prisma, Space } from '@prisma/client';
import { prisma } from '../lib/prisma';

// Consultas a la tabla Space. El servicio decide las reglas; aqui solo se habla con la base.

export function findAll(): Promise<Space[]> {
  return prisma.space.findMany({ orderBy: { id: 'asc' } });
}

export function findByOwner(ownerId: number): Promise<Space[]> {
  return prisma.space.findMany({ where: { ownerId }, orderBy: { id: 'asc' } });
}

export function findById(id: number): Promise<Space | null> {
  return prisma.space.findUnique({ where: { id } });
}

export function create(data: Prisma.SpaceUncheckedCreateInput): Promise<Space> {
  return prisma.space.create({ data });
}

export function update(id: number, data: Prisma.SpaceUncheckedUpdateInput): Promise<Space> {
  return prisma.space.update({ where: { id }, data });
}

export async function remove(id: number): Promise<void> {
  await prisma.space.delete({ where: { id } });
}
